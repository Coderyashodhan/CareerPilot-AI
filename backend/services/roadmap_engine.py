SUPPORTED_ROLES = [
    "Software Engineer",
    "Full Stack Developer",
    "AI Engineer",
    "Data Analyst",
    "Data Scientist",
    "Cloud Engineer",
    "DevOps Engineer",
]


ROLE_PLANS = {
    "Software Engineer": {
        "skills": ["Data Structures", "Algorithms", "OOP", "SQL", "System Design", "Testing", "Git"],
        "projects": ["DSA tracker CLI", "REST API service", "Scalable URL shortener"],
        "topics": ["Arrays and strings", "Trees and graphs", "DBMS", "OOP design", "System design basics"],
        "resources": ["NeetCode roadmap", "CS50x", "System Design Primer", "LeetCode patterns"],
    },
    "Full Stack Developer": {
        "skills": ["HTML", "CSS", "JavaScript", "React", "REST API", "Database", "Authentication"],
        "projects": ["Portfolio CMS", "Job tracker app", "Full-stack SaaS dashboard"],
        "topics": ["React state", "API design", "Auth flows", "SQL modeling", "Deployment"],
        "resources": ["MDN Web Docs", "React docs", "Full Stack Open", "Flask docs"],
    },
    "AI Engineer": {
        "skills": ["Python", "Machine Learning", "Deep Learning", "NLP", "PyTorch", "MLOps", "Statistics"],
        "projects": ["Resume classifier", "RAG chatbot", "Model monitoring dashboard"],
        "topics": ["Linear algebra", "Model evaluation", "Transformers", "Vector search", "Deployment"],
        "resources": ["fast.ai", "DeepLearning.AI", "Hugging Face course", "Made With ML"],
    },
    "Data Analyst": {
        "skills": ["SQL", "Excel", "Python", "Statistics", "Data Visualization", "Tableau", "Power BI"],
        "projects": ["Sales dashboard", "Customer churn analysis", "SQL case study portfolio"],
        "topics": ["Joins", "Window functions", "Charts", "A/B testing", "Business metrics"],
        "resources": ["Mode SQL tutorial", "Kaggle Learn", "Storytelling with Data", "Tableau training"],
    },
    "Data Scientist": {
        "skills": ["Python", "SQL", "Statistics", "Pandas", "Machine Learning", "Scikit-learn", "Experimentation"],
        "projects": ["Recommendation model", "Forecasting notebook", "End-to-end ML pipeline"],
        "topics": ["Feature engineering", "Model selection", "Metrics", "Causal thinking", "ML systems"],
        "resources": ["Kaggle Learn", "StatQuest", "Hands-On ML", "Made With ML"],
    },
    "Cloud Engineer": {
        "skills": ["Linux", "Networking", "AWS", "Docker", "Kubernetes", "Terraform", "Monitoring"],
        "projects": ["Cloud resume challenge", "Containerized app deployment", "IaC VPC lab"],
        "topics": ["IAM", "VPC", "Containers", "Load balancing", "Security basics"],
        "resources": ["AWS Skill Builder", "Kubernetes docs", "Terraform tutorials", "Linux Journey"],
    },
    "DevOps Engineer": {
        "skills": ["Linux", "Git", "Docker", "Kubernetes", "CI/CD", "Terraform", "Monitoring", "Scripting"],
        "projects": ["CI/CD pipeline", "Kubernetes deployment", "Observability stack"],
        "topics": ["Pipelines", "Containers", "Infrastructure as Code", "Logs and metrics", "Incident basics"],
        "resources": ["Docker docs", "Kubernetes docs", "Terraform tutorials", "DevOps Roadmap"],
    },
}


def normalize_skills(skills):
    if isinstance(skills, str):
        skills = [item.strip() for item in skills.split(",")]
    return [skill.strip() for skill in (skills or []) if skill and skill.strip()]


def generate_roadmap(target_role, current_skills=None, experience_level="Beginner"):
    role = target_role if target_role in ROLE_PLANS else "Software Engineer"
    plan = ROLE_PLANS[role]
    current = normalize_skills(current_skills)
    current_lower = {skill.lower() for skill in current}
    missing = [skill for skill in plan["skills"] if skill.lower() not in current_lower]
    level = experience_level or "Beginner"

    beginner_skills = missing[:3] or plan["skills"][:3]
    intermediate_skills = missing[3:6] or plan["skills"][2:5]
    advanced_skills = missing[6:] or plan["skills"][4:]

    return {
        "target_role": role,
        "experience_level": level,
        "current_skills": current,
        "missing_skills": missing,
        "stages": [
            {
                "name": "Beginner Stage",
                "timeline": "Weeks 1-4",
                "required_skills": beginner_skills,
                "learning_resources": plan["resources"][:2],
                "recommended_projects": [plan["projects"][0]],
                "interview_topics": plan["topics"][:2],
            },
            {
                "name": "Intermediate Stage",
                "timeline": "Weeks 5-8",
                "required_skills": intermediate_skills,
                "learning_resources": plan["resources"][1:3],
                "recommended_projects": [plan["projects"][1]],
                "interview_topics": plan["topics"][2:4],
            },
            {
                "name": "Advanced Stage",
                "timeline": "Weeks 9-12",
                "required_skills": advanced_skills,
                "learning_resources": plan["resources"][2:],
                "recommended_projects": [plan["projects"][2]],
                "interview_topics": plan["topics"][3:],
            },
        ],
    }
