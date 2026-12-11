/**
 * Structured portfolio content data.
 * Edit items here to update Skills, Projects, Experience, Certifications, or Education
 * without touching HTML markup.
 */

export const HIGHLIGHT_CARDS = [
  {
    index: '01 · FULL-STACK',
    title: 'End-to-End Web Architecture',
    description: 'React, Next.js, Node.js, PostgreSQL & MongoDB — from UI to database, shipped cleanly'
  },
  {
    index: '02 · MULTI-PLATFORM',
    title: 'Web, Desktop & Systems',
    description: 'Production web apps, Java desktop software, and Python systems-monitoring utilities'
  },
  {
    index: '03 · FUNDAMENTALS',
    title: 'DSA & Problem Solving',
    description: 'Core data structures and algorithms applied directly in real-world engineering projects'
  }
];

export const SKILL_CATEGORIES = [
  {
    index: '01',
    icon: 'code',
    title: 'Languages',
    tags: ['JavaScript (ES6+)', 'TypeScript', 'C++', 'Python', 'Java']
  },
  {
    index: '02',
    icon: 'layout',
    title: 'Frontend',
    tags: ['React.js', 'Next.js', 'HTML5 & CSS3', 'Tailwind CSS', 'Responsive Design', 'Flexbox / Grid']
  },
  {
    index: '03',
    icon: 'server',
    title: 'Backend',
    tags: ['Node.js', 'Express.js', 'PostgreSQL', 'Supabase', 'MongoDB', 'RESTful APIs']
  },
  {
    index: '04',
    icon: 'wrench',
    title: 'Tools & Platforms',
    tags: ['Git & GitHub', 'Automation Anywhere', 'Vite', 'VS Code']
  },
  {
    index: '05',
    icon: 'cpu',
    title: 'CS Fundamentals',
    tags: ['Data Structures & Algorithms', 'Object-Oriented Programming']
  },
  {
    index: '06',
    icon: 'sparkles',
    title: 'Soft Skills',
    tags: ['Problem-Solving', 'Team Player', 'Adaptability']
  }
];

export const FEATURED_PROJECTS = [
  {
    title: 'Beyond the Rumour Mill',
    type: 'Full-Stack',
    date: 'Nov 2026',
    stack: 'Next.js · React · TypeScript · Supabase · PostgreSQL',
    screenshots: [
      {
        src: 'assets/Beyond-the-Rumour-mill-1.png',
        alt: 'Beyond the Rumour Mill — evidence-based placement prep landing page'
      },
      {
        src: 'assets/Beyond-the-Rumour-mill-2.png',
        alt: 'Beyond the Rumour Mill — hostel rumour verification cards'
      },
      {
        src: 'assets/Beyond-the-Rumour-mill-3.png',
        alt: 'Beyond the Rumour Mill — company prep brief and verified experiences'
      },
      {
        src: 'assets/Beyond-the-Rumour-mill-4.png',
        alt: 'Beyond the Rumour Mill — company drive selector'
      }
    ],
    description:
      'A personalized placement preparation engine that analyses verified interview experiences and company placement requirements to identify relevant topics and generate structured, drive-oriented study plans for students. Formulated topic-ranking and weekly scheduling logic that prioritizes the top 12 preparation topics by experience frequency and recency, distributes them across remaining preparation weeks, and saves plans through an atomic Supabase database operation. Built student workflows including interactive checklists, progress tracking, onboarding, profile management, and a Markdown export route using Next.js Server Actions, Route Handlers, and PostgreSQL.',
    // TODO: Update with exact Beyond the Rumour Mill Live Demo and GitHub repository URLs
    githubUrl: 'https://github.com/MrHarsh-tech'
  },
  {
    title: 'Smart Parking Management System',
    type: 'Desktop App',
    date: 'Jul 2026',
    stack: 'Java · Data Structures',
    screenshot: {
      src: 'assets/parking.jpg',
      alt: 'Smart Parking Management System — slot grid and vehicle management'
    },
    description:
      'A standalone desktop application in Java for managing parking spaces, vehicle information, reservations, and day-to-day parking activities. Under the hood it implements four core data structures — arrays, queues, hash maps, and linked lists — for parking-slot allocation, waiting-queue management, vehicle searching, and parking-history tracking, consolidating slot-status monitoring and detailed reporting into one streamlined system for on-site staff.',
    githubUrl: 'https://github.com/MrHarsh-tech/Smart-Parking-Management-System'
  },
  {
    title: 'Task Arena',
    type: 'Full-Stack',
    date: 'May 2026',
    stack: 'React.js · Tailwind CSS · Node.js · Express.js · MongoDB',
    screenshots: [
      {
        src: 'assets/TaskArena-1.png',
        alt: 'Task Arena — landing page'
      },
      {
        src: 'assets/TaskArena-5.png',
        alt: 'Task Arena — student analytics dashboard and score trend'
      },
      {
        src: 'assets/TaskArena-3.png',
        alt: 'Task Arena — available challenges grid'
      },
      {
        src: 'assets/TaskArena-4.png',
        alt: 'Task Arena — global leaderboard'
      },
      {
        src: 'assets/TaskArena-6.png',
        alt: 'Task Arena — category mastery and recent attempts'
      },
      {
        src: 'assets/TaskArena-2.png',
        alt: 'Task Arena — platform features overview'
      }
    ],
    description:
      'A gamified educational platform designed to improve student engagement, motivation, and long-term learning retention through interactive challenges, learning paths, and progress-tracking features. Engineered a separate React.js frontend and a Node.js/Express.js backend connected via REST APIs using an MVC-based architecture, with secure persistent user sessions through JWT authentication and reliable MongoDB-backed data storage.',
    liveUrl: 'https://taskarena-do2h.onrender.com/',
    githubUrl: 'https://github.com/MrHarsh-tech/TaskArena'
  },
  {
    title: 'Real-Time System Monitoring Dashboard',
    type: 'Systems Tool',
    date: 'Dec 2025',
    stack: 'Python · psutil · Matplotlib',
    screenshot: {
      src: 'assets/monitor.jpg',
      alt: 'Real-Time System Monitoring Dashboard — CPU, memory, network charts'
    },
    description:
      "A real-time dashboard that tracks five core system metrics — CPU, memory, disk usage, network traffic, and process count — with threshold-based alerts for conditions that need attention. It's built to be used continuously, with pause/resume controls, adjustable update intervals, and toggleable network views.",
    githubUrl: 'https://github.com/MrHarsh-tech/Real-time-system-monitoring-dashboard'
  }
];

export const MORE_PROJECTS = [];

export const EXPERIENCES = [
  {
    title: 'Full-Stack Web Development — Virtual Internship',
    date: 'Sep 2026 – Oct 2026',
    org: 'CodSoft',
    descriptionHtml: `
      <strong>Built three full-stack web applications</strong> with Next.js (App Router), Prisma ORM, NextAuth.js, Zod, and Tailwind CSS:
      <span style="display:block; margin-top: 8px; padding-left: 14px; text-indent: -10px;">• <strong>JobConnect</strong> — Job portal with role-based candidate/recruiter workflows and application-pipeline tracking</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• <strong>Restaurant Ordering &amp; Table Management</strong> — Live order tracking and automated table-status synchronization</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• <strong>EduManage</strong> — School ERP with role-based dashboards for admins, teachers, and students</span>
      <span style="display:block; margin-top: 8px;">Designed relational database schemas and role-based authentication/authorization for each application, shipping all three to a <strong>production build with zero compilation errors</strong>.</span>
    `
  },
  {
    title: 'Data Structures & Algorithms — Certified Training',
    date: 'Jul 2026 – Aug 2026',
    org: 'Lovely Professional University',
    orgLink: {
      label: 'Certificate of Merit',
      url: 'https://drive.google.com/file/d/1n4EEzKniA0Xp9iUdvaWaa07a_RZWmwY4/view?usp=sharing'
    },
    descriptionHtml: `
      Mentor-guided skill-development course covering core data structures and their practical applications in software development:
      <span style="display:block; margin-top: 8px; padding-left: 14px; text-indent: -10px;">• Reinforced core data structures — arrays, linked lists, queues, and hash maps — through instructor-guided problem solving</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• <strong>Capstone Project:</strong> <a href="https://github.com/MrHarsh-tech/Smart-Parking-Management-System" target="_blank" rel="noopener">Smart Parking Management System</a> — Java desktop application implementing all four data structures for slot allocation, waiting-queue management, vehicle search, and history tracking</span>
      <span style="display:block; margin-top: 8px;">Awarded <strong>Certificate of Merit (Grade A)</strong> upon project completion.</span>
    `
  },
  {
    title: 'CyberSmart Awareness Trainer (CSR Initiative)',
    date: 'Jul 2025 – Aug 2025',
    org: 'WNS Cares Foundation',
    descriptionHtml: `
      <strong>Trained 40+ community members</strong> across five WNS Cybersmart modules:
      <span style="display:block; margin-top: 8px; padding-left: 14px; text-indent: -10px;">• Social media safety &amp; privacy</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• Cyberbullying awareness &amp; response</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• Financial security &amp; digital safety</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• Public internet safety</span>
      <span style="display:block; margin-top: 4px; padding-left: 14px; text-indent: -10px;">• Cyber grooming awareness</span>
      <span style="display:block; margin-top: 8px;">Delivered in-person sessions with live Q&amp;A and hands-on demos covering password security, two-factor authentication, and phishing detection, documenting outcomes via geo-tagged field photos and an Excel-based certification log for CSR reporting.</span>
    `
  }
];

export const CERTIFICATIONS = [
  {
    name: 'Cloud Computing',
    issuerText: 'Elite Certificate — NPTEL, IIT Kharagpur',
    date: 'Oct 2026',
    url: 'https://drive.google.com/file/d/1hcoqNmj0KKZarm1pHWmvF1gpT5-yo0_r/view?usp=sharing'
  },
  {
    name: 'Data Structures Fundamentals: Basics to Applications',
    issuerPrefix: 'Certificate of Merit, Grade A — ',
    issuerLink: { label: 'Lovely Professional University', url: 'https://www.lpu.in/skilldevelopment/' },
    date: 'Jul 2026',
    url: 'https://drive.google.com/file/d/1n4EEzKniA0Xp9iUdvaWaa07a_RZWmwY4/view?usp=sharing'
  },
  {
    name: 'Database Management System – Part 1',
    issuerLink: { label: 'Infosys Springboard', url: 'https://infyspringboard.onwingspan.com/web/en/login' },
    date: 'Jul 2026',
    url: 'https://drive.google.com/file/d/1jp-HQObYQ9GBl4G_x8fHGJxAjkkNm2ws/view?usp=sharing'
  },
  {
    name: 'Gen AI — NASSCOM',
    issuerLink: { label: 'Skill Development Program', url: 'https://www.sfjbs.com/' },
    date: 'May 2026',
    url: 'https://drive.google.com/file/d/18uMShSKF6gZ7o1etLVlnDnB6ibTXA-Bs/view?usp=sharing'
  },
  {
    name: 'Cascading Style Sheets',
    issuerLink: { label: 'HackerRank', url: 'https://www.hackerrank.com/home' },
    date: 'Oct 2024',
    url: 'https://drive.google.com/file/d/1tbDIf0ZY2aT6oIuPjP3y0Pqh7zJb_L5v/view?usp=sharing'
  },
  {
    name: 'Effective Time Management',
    issuerLink: { label: 'Master Union', url: 'https://mastersunion.org/' },
    date: 'Oct 2024',
    url: 'https://drive.google.com/file/d/1YMGWuVBshy0xNz4pxfzxEOf27koZ71xt/view?usp=sharing'
  }
];

export const EDUCATION = [
  {
    school: 'Lovely Professional University',
    location: 'Phagwara, Punjab',
    degree: 'B.Tech, Computer Science & Engineering — CGPA 7.11',
    when: 'Aug 2024 – Present'
  },
  {
    school: 'R. N. Sr. Sec. School',
    location: 'Jamalpur, Haryana',
    degree: 'Intermediate (12th) — 78.6%',
    when: 'May 2023 – Mar 2024'
  },
  {
    school: 'Saraswati Sr. Sec. School',
    location: 'Baslambi, Haryana',
    degree: 'Matriculation (10th) — 79.4%',
    when: 'May 2021 – Mar 2022'
  }
];
