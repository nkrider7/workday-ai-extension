import type { ResumeData } from "@/types/resume";

/** Sample parsed resume for testing — no PDF upload or Gemini required */
export const SAMPLE_RESUME: ResumeData = {
  personal: {
    firstName: "Narendra",
    lastName: "Nishad",
    email: "narendranishad59@gmail.com",
    phone: "+91 8938850519",
    location: "Aligarh, Uttar Pradesh, India",
    linkedin: "https://linkedin.com/in/narendra-nishad",
    github: "https://github.com/narendra-nishad",
  },
  experience: [
    {
      company: "Boomzo",
      title: "Full Stack Developer",
      location: "Aligarh, India",
      startDate: "2024-07",
      endDate: "2025-06",
      description:
        "Developed cross-platform applications using React Native (Expo), Next.js, and FlutterFlow. Redesigned and developed the official company website in Next.js for SEO and performance. Collaborated with cross-functional teams using Git and GitHub. Contributed to client projects: MediHelp Global (Next.js, 90% SEO improvement), TechTrail DMC (responsive UI and SEO).",
    },
    {
      company: "DevXquad",
      title: "Frontend Developer Intern",
      location: "Remote, India",
      startDate: "2024-05",
      endDate: "2024-07",
      description:
        "Developed a Next.js web app for a link shortener system. Designed dynamic frontends using ShadCN UI and Tailwind CSS. Collaborated with the team to brainstorm and implement features.",
    },
  ],
  education: [
    {
      school: "Raja Mahendra Pratap Singh State University",
      degree: "Bachelor of Computer Applications",
      field: "Computer Applications",
      endDate: "2025",
      gpa: "80%",
    },
  ],
  skills: [
    "React",
    "Next.js",
    "React Native",
    "Expo",
    "Node.js",
    "Express",
    "TypeScript",
    "JavaScript",
    "Tailwind CSS",
    "Material UI",
    "ShadCN",
    "PostgreSQL",
    "MongoDB",
    "REST APIs",
    "Git",
    "GitHub",
    "Figma",
    "SEO",
    "FlutterFlow",
  ],
  certifications: [],
};

export const SAMPLE_RAW_TEXT = `
Narendra Nishad
+91 8938850519 | narendranishad59@gmail.com
LinkedIn | GitHub | Portfolio

Education
Raja Mahendra Pratap Singh State University — Aligarh, Uttar Pradesh
Bachelor of Computer Applications | 2025 | 80%
Relevant Coursework: Web Development (React & Next.js), Mobile App Development (React Native, Expo), Database Management Systems, Server-side Programming (Node.js, Express)

Experience
Boomzo — Full Stack Developer | July 2024 – June 2025 | Aligarh, India
DevXquad — Frontend Developer Intern | May 2024 – July 2024 | Remote, India

Projects
Soul Arise App — React Native (Expo), React, Next.js, Node.js
`.trim();
