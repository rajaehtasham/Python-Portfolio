"""Idempotent management command to populate realistic sample marketplace data."""

from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone

from companies.models import Company
from jobs.models import Job, JobCategory, Skill


CATEGORIES = [
    ("Software Engineering", "Code2", "Backend, frontend, full-stack, and platform engineering roles."),
    ("Product & Design", "Palette", "Product management, UX research, and interface design."),
    ("Data & AI", "BarChart3", "Data engineering, analytics, and applied machine learning."),
    ("Cloud & DevOps", "Cloud", "Site reliability, Kubernetes infrastructure, and CI/CD."),
    ("Cybersecurity", "ShieldCheck", "Application security, threat detection, and compliance."),
    ("Finance & Operations", "Landmark", "Financial strategy, global people ops, and revenue ops."),
]

COMPANIES = [
    {
        "name": "Northstar Cloud",
        "tagline": "Distributed developer infrastructure built for global engineering teams.",
        "description": "Northstar Cloud builds low-latency observability and deployment pipelines used by enterprise SaaS teams across 40 countries.",
        "industry": "Cloud Infrastructure",
        "company_size": "250-500 employees",
        "website": "https://northstarcloud.example.com",
        "location": "London, United Kingdom",
        "is_verified": True,
        "is_featured": True,
    },
    {
        "name": "Meridian FinTech",
        "tagline": "Cross-border treasury and instant settlement APIs for modern businesses.",
        "description": "Meridian simplifies international B2B payments, multi-currency accounts, and automated reconciliation.",
        "industry": "Financial Technology",
        "company_size": "500-1,000 employees",
        "website": "https://meridianfintech.example.com",
        "location": "Toronto, Canada",
        "is_verified": True,
        "is_featured": True,
    },
    {
        "name": "Aether Health",
        "tagline": "Connected clinical workflow software improving patient outcomes.",
        "description": "Aether Health partners with hospitals and clinics across Europe and North America to modernize care coordination.",
        "industry": "HealthTech",
        "company_size": "100-250 employees",
        "website": "https://aetherhealth.example.com",
        "location": "Berlin, Germany",
        "is_verified": True,
        "is_featured": True,
    },
    {
        "name": "Vector Studio",
        "tagline": "Collaborative design systems and interactive prototyping for product teams.",
        "description": "Vector Studio creates precision creative tools used by over 80,000 product designers worldwide.",
        "industry": "Design Software",
        "company_size": "50-100 employees",
        "website": "https://vectorstudio.example.com",
        "location": "Amsterdam, Netherlands",
        "is_verified": True,
        "is_featured": True,
    },
    {
        "name": "Cobalt Security",
        "tagline": "Continuous API security posture and zero-trust access management.",
        "description": "Cobalt Security helps regulated enterprises detect vulnerabilities before code reaches production.",
        "industry": "Cybersecurity",
        "company_size": "200-500 employees",
        "website": "https://cobaltsecurity.example.com",
        "location": "Singapore",
        "is_verified": True,
        "is_featured": True,
    },
    {
        "name": "Horizon Logistics",
        "tagline": "Real-time supply chain intelligence for sustainable global freight.",
        "description": "Horizon tracks maritime, air, and land shipments with predictive customs and routing analytics.",
        "industry": "Supply Chain Tech",
        "company_size": "1,000+ employees",
        "website": "https://horizonlogistics.example.com",
        "location": "Dubai, UAE",
        "is_verified": True,
        "is_featured": True,
    },
]

JOBS = [
    {
        "title": "Senior Backend Engineer (Python / Django)",
        "company": "Northstar Cloud",
        "category": "Software Engineering",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.REMOTE,
        "experience_level": Job.ExperienceLevel.SENIOR,
        "location": "Remote (EMEA / Americas)",
        "min_salary": 115000,
        "max_salary": 148000,
        "salary_currency": "USD",
        "vacancies": 2,
        "is_featured": True,
        "skills": ["Python", "Django", "PostgreSQL", "Redis", "Docker"],
        "description": "Design and scale high-throughput REST APIs and asynchronous billing and telemetry services for our global cloud platform.",
        "responsibilities": "Architect resilient Django services, optimize PostgreSQL queries, mentor mid-level engineers, and collaborate with SRE on observability.",
        "requirements": "4+ years of production Python/Django experience, strong SQL tuning skills, and familiarity with containerized deployments.",
    },
    {
        "title": "Full-Stack Product Engineer (React & Django)",
        "company": "Meridian FinTech",
        "category": "Software Engineering",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.HYBRID,
        "experience_level": Job.ExperienceLevel.MID,
        "location": "Toronto, Canada",
        "min_salary": 98000,
        "max_salary": 125000,
        "salary_currency": "CAD",
        "vacancies": 1,
        "is_featured": True,
        "skills": ["React", "JavaScript", "Tailwind CSS", "Python", "PostgreSQL"],
        "description": "Build customer-facing treasury dashboards and multi-currency workflow APIs used daily by finance leaders.",
        "responsibilities": "Deliver end-to-end features across React and DRF, maintain accessible UI components, and write automated integration tests.",
        "requirements": "3+ years shipping modern React interfaces and Python web services with strong attention to data accuracy.",
    },
    {
        "title": "Lead Product Designer (Design Systems)",
        "company": "Vector Studio",
        "category": "Product & Design",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.REMOTE,
        "experience_level": Job.ExperienceLevel.LEAD,
        "location": "Remote (Global)",
        "min_salary": 120000,
        "max_salary": 150000,
        "salary_currency": "EUR",
        "vacancies": 1,
        "is_featured": True,
        "skills": ["Figma", "Design Systems", "UI/UX", "Accessibility"],
        "description": "Lead the architecture and evolution of Vector Studio's core component system across web and desktop workspaces.",
        "responsibilities": "Partner with frontend engineers on token pipelines, run usability reviews, and guide design standards across four squads.",
        "requirements": "6+ years in SaaS product design with a portfolio demonstrating scalable enterprise UI systems.",
    },
    {
        "title": "Data Platform Engineer",
        "company": "Horizon Logistics",
        "category": "Data & AI",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.HYBRID,
        "experience_level": Job.ExperienceLevel.MID,
        "location": "Dubai, UAE",
        "min_salary": 90000,
        "max_salary": 118000,
        "salary_currency": "USD",
        "vacancies": 2,
        "is_featured": True,
        "skills": ["Python", "PostgreSQL", "Apache Kafka", "Airflow", "SQL"],
        "description": "Build streaming ingestion pipelines turning millions of daily vessel and port events into reliable ETA predictions.",
        "responsibilities": "Maintain real-time event pipelines, improve warehouse data quality checks, and partner with data science teams.",
        "requirements": "3+ years in data engineering using Python, SQL, and distributed streaming platforms.",
    },
    {
        "title": "Site Reliability Engineer (Kubernetes)",
        "company": "Aether Health",
        "category": "Cloud & DevOps",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.HYBRID,
        "experience_level": Job.ExperienceLevel.SENIOR,
        "location": "Berlin, Germany",
        "min_salary": 95000,
        "max_salary": 122000,
        "salary_currency": "EUR",
        "vacancies": 1,
        "is_featured": True,
        "skills": ["Docker", "Kubernetes", "Terraform", "AWS", "Linux"],
        "description": "Ensure 99.99% availability and strict healthcare compliance across our multi-region European cloud infrastructure.",
        "responsibilities": "Automate infrastructure with Terraform, manage Kubernetes clusters, and refine incident response playbooks.",
        "requirements": "4+ years operating production Linux and Kubernetes workloads with strong security fundamentals.",
    },
    {
        "title": "Application Security Engineer",
        "company": "Cobalt Security",
        "category": "Cybersecurity",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.ON_SITE,
        "experience_level": Job.ExperienceLevel.MID,
        "location": "Singapore",
        "min_salary": 105000,
        "max_salary": 135000,
        "salary_currency": "USD",
        "vacancies": 1,
        "is_featured": True,
        "skills": ["AppSec", "OAuth2", "Python", "Penetration Testing", "API Security"],
        "description": "Perform threat modeling, automated SAST/DAST integration, and architecture reviews for high-growth SaaS clients.",
        "responsibilities": "Lead security design reviews, triage vulnerability reports, and build developer security tooling in Python.",
        "requirements": "3+ years in application or product security with deep knowledge of OWASP Top 10 and JWT/OAuth2 flows.",
    },
    {
        "title": "Junior Frontend Developer (React & Tailwind)",
        "company": "Vector Studio",
        "category": "Software Engineering",
        "employment_type": Job.EmploymentType.FULL_TIME,
        "workplace_type": Job.WorkplaceType.REMOTE,
        "experience_level": Job.ExperienceLevel.JUNIOR,
        "location": "Remote (Europe)",
        "min_salary": 48000,
        "max_salary": 62000,
        "salary_currency": "EUR",
        "vacancies": 2,
        "is_featured": False,
        "skills": ["React", "JavaScript", "Tailwind CSS", "Git"],
        "description": "Join our web experience team to craft fast, responsive onboarding flows and marketing-to-app journeys.",
        "responsibilities": "Implement reusable React components, collaborate closely with designers, and write clean unit tests.",
        "requirements": "1+ year building React applications with solid HTML/CSS and REST API integration fundamentals.",
    },
    {
        "title": "Financial Operations Analyst",
        "company": "Meridian FinTech",
        "category": "Finance & Operations",
        "employment_type": Job.EmploymentType.CONTRACT,
        "workplace_type": Job.WorkplaceType.HYBRID,
        "experience_level": Job.ExperienceLevel.MID,
        "location": "London, United Kingdom",
        "min_salary": 65000,
        "max_salary": 80000,
        "salary_currency": "GBP",
        "vacancies": 1,
        "is_featured": False,
        "skills": ["SQL", "Financial Modeling", "Excel", "Reconciliation"],
        "description": "Oversee daily multi-currency settlement monitoring and partner with engineering to automate exception handling.",
        "responsibilities": "Analyze settlement flows, prepare monthly treasury reports, and refine operational controls.",
        "requirements": "2+ years in fintech or payments operations with strong SQL and analytical communication skills.",
    },
]


class Command(BaseCommand):
    help = "Seed realistic categories, companies, skills, and sample jobs for WeJob."

    def handle(self, *args, **options):
        category_map = {}
        for name, icon_name, description in CATEGORIES:
            cat, _ = JobCategory.objects.update_or_create(
                name=name,
                defaults={"icon_name": icon_name, "description": description},
            )
            category_map[name] = cat

        company_map = {}
        for comp_data in COMPANIES:
            comp, _ = Company.objects.update_or_create(
                name=comp_data["name"],
                defaults=comp_data,
            )
            company_map[comp.name] = comp

        deadline = timezone.now().date() + timedelta(days=45)
        created_count = 0
        for idx, job_data in enumerate(JOBS):
            company = company_map[job_data["company"]]
            category = category_map[job_data["category"]]
            skill_names = job_data["skills"]

            job, created = Job.objects.update_or_create(
                title=job_data["title"],
                company=company,
                defaults={
                    "category": category,
                    "employment_type": job_data["employment_type"],
                    "workplace_type": job_data["workplace_type"],
                    "experience_level": job_data["experience_level"],
                    "location": job_data["location"],
                    "min_salary": job_data["min_salary"],
                    "max_salary": job_data["max_salary"],
                    "salary_currency": job_data["salary_currency"],
                    "vacancies": job_data["vacancies"],
                    "is_featured": job_data["is_featured"],
                    "description": job_data["description"],
                    "responsibilities": job_data["responsibilities"],
                    "requirements": job_data["requirements"],
                    "status": Job.Status.ACTIVE,
                    "application_deadline": deadline,
                    "published_at": timezone.now() - timedelta(hours=idx * 6),
                },
            )
            skills = [Skill.objects.get_or_create(name=s)[0] for s in skill_names]
            job.required_skills.set(skills)
            if created:
                created_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(category_map)} categories, {len(company_map)} companies, "
                f"and {len(JOBS)} jobs ({created_count} newly created)."
            )
        )
