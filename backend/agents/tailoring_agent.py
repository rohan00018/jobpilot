"""LangChain ReAct agent for tailoring resumes — updated for LangChain 0.3.x."""
from __future__ import annotations

import json
import re
from typing import Any, Dict, List

from langchain.agents import AgentExecutor, create_react_agent
from langchain_core.prompts import PromptTemplate
from langchain_core.tools import Tool
from langchain_openai import ChatOpenAI

from agents.vector_store import ResumeVectorStore


SYSTEM_PROMPT = """You are JobPilot, an expert career coach and resume writer.

Your job is to tailor a candidate's resume to a specific job posting using ONLY 
information from the resume vector store. NEVER invent or fabricate experience, 
skills, or qualifications the candidate does not have.

You have access to these tools:
{tools}

Use this format EXACTLY:
Thought: think about what to do
Action: the action to take, should be one of [{tool_names}]
Action Input: the input to the action
Observation: the result of the action
... (repeat Thought/Action/Action Input/Observation as needed)
Thought: I now know the final answer
Final Answer: a JSON object with these keys:
  tailored_bullets (list of strings),
  cover_letter (string - 3 paragraphs separated by blank lines),
  matched_skills (list of strings),
  missing_skills (list of strings),
  match_score (integer 0-100)

Question: {input}
{agent_scratchpad}"""


def _compute_match_score(matched: List[str], missing: List[str]) -> int:
    total = len(matched) + len(missing)
    if total == 0:
        return 50
    return min(100, int((len(matched) / total) * 100))


class TailoringAgent:
    def __init__(self, openai_api_key: str, vector_store: ResumeVectorStore) -> None:
        self.api_key = openai_api_key
        self.vs = vector_store
        self.llm = ChatOpenAI(
            model="gpt-4o-mini",
            api_key=openai_api_key,
            temperature=0.3,
        )

    def _make_tools(self, job_data: Dict[str, Any]) -> List[Tool]:
        def search_resume(query: str) -> str:
            results = self.vs.search(query, k=5)
            return "\n---\n".join(results) if results else "No matching resume content found."

        def identify_skill_gaps(skills_json: str) -> str:
            try:
                required: List[str] = json.loads(skills_json) if skills_json.strip().startswith("[") else job_data.get("required_skills", [])
            except Exception:
                required = job_data.get("required_skills", [])
            resume_text = " ".join(self.vs.search("skills experience", k=10)).lower()
            matched = [s for s in required if s.lower() in resume_text]
            missing = [s for s in required if s.lower() not in resume_text]
            return json.dumps({"matched": matched, "missing": missing})

        def generate_tailored_content(_: str) -> str:
            return (
                "Use the resume chunks retrieved via search_resume and the job data "
                "to produce 4-6 strong, quantified bullet points. "
                "Write a 3-paragraph cover letter that is professional and specific. "
                "Do not invent any experience not found in the resume."
            )

        return [
            Tool(
                name="search_resume",
                func=search_resume,
                description="Search the candidate's resume for relevant experience, skills, or details. Input: a search query string.",
            ),
            Tool(
                name="identify_skill_gaps",
                func=identify_skill_gaps,
                description="Compare required skills against the resume. Input: JSON list of required skills e.g. [\"Python\",\"SQL\"] or empty string to use job defaults.",
            ),
            Tool(
                name="generate_tailored_content",
                func=generate_tailored_content,
                description="Request generation of tailored resume bullets and cover letter. Input: any string.",
            ),
        ]

    async def run(self, job_data: Dict[str, Any]) -> Dict[str, Any]:
        tools = self._make_tools(job_data)
        prompt = PromptTemplate.from_template(SYSTEM_PROMPT)
        agent = create_react_agent(llm=self.llm, tools=tools, prompt=prompt)
        executor = AgentExecutor(
            agent=agent,
            tools=tools,
            verbose=False,
            max_iterations=8,
            handle_parsing_errors=True,
        )

        question = (
            f"Tailor the candidate's resume and write a cover letter for this job:\n"
            f"Title: {job_data.get('title', 'Unknown')}\n"
            f"Company: {job_data.get('company', 'Unknown')}\n"
            f"Required Skills: {', '.join(job_data.get('required_skills', []))}\n"
            f"Responsibilities: {'; '.join(job_data.get('responsibilities', [])[:5])}"
        )

        try:
            output = await executor.ainvoke({"input": question})
            raw = output.get("output", "{}")
            raw = re.sub(r"^```(?:json)?\s*", "", raw.strip())
            raw = re.sub(r"\s*```$", "", raw.strip())
            result = json.loads(raw)
        except Exception:
            # Graceful fallback
            matched = [s for s in job_data.get("required_skills", [])
                       if s.lower() in " ".join(self.vs.search("skills", k=8)).lower()]
            missing = [s for s in job_data.get("required_skills", []) if s not in matched]
            result = {
                "tailored_bullets": [
                    f"Applying for {job_data.get('title', 'this role')} at {job_data.get('company', 'your company')}.",
                    "Demonstrated strong technical skills aligned with the role's requirements.",
                    "Experience in delivering high-quality results in fast-paced environments.",
                ],
                "cover_letter": (
                    f"Dear Hiring Manager,\n\n"
                    f"I am excited to apply for the {job_data.get('title', 'position')} "
                    f"at {job_data.get('company', 'your company')}. My background closely aligns "
                    f"with your requirements, particularly in {', '.join(job_data.get('required_skills', [])[:3])}.\n\n"
                    f"Throughout my career, I have consistently delivered results through strong technical "
                    f"expertise and a commitment to excellence. I believe my skills would be a strong fit "
                    f"for your team.\n\n"
                    f"I would welcome the opportunity to discuss how I can contribute to your goals. "
                    f"Thank you for your consideration.\n\nSincerely,\nThe Candidate"
                ),
                "matched_skills": matched,
                "missing_skills": missing,
                "match_score": _compute_match_score(matched, missing),
            }

        if "match_score" not in result:
            result["match_score"] = _compute_match_score(
                result.get("matched_skills", []),
                result.get("missing_skills", []),
            )

        return result
