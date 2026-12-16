export function getInitialSeedData() {
  return {
    site_profile: {
      display_name: 'ALI HASSAN SALI',
      brand_mark: 'AHS',
      role_title: 'Computer Science Student & Full-Stack Developer',
      hero_headline:
        'Engineering deliberate software across web systems, computer vision, and applied AI.',
      hero_subcopy:
        'BSCS developer building production web platforms, sensor-fusion prototypes, and machine learning pipelines with clean architecture and visual restraint.',
      bio: 'I am ALI HASSAN SALI, a Computer Science student and developer focused on turning complex technical problems into clear, dependable software. My work spans custom WordPress & PHP engineering, full-stack ML deployment, and real-time camera–radar sensor fusion.',
      profile_image: 'assets/images/profile_pic.jpg',
      location: 'Philippines',
      availability_open: 1,
      availability_label: 'Open to collaborations & roles',
      email: 'alihassansa@gmail.com',
      github_url: 'https://github.com/Asddfass',
      linkedin_url: '',
      resume_url: '',
    },
    projects: [
      {
        slug: 'blindspot-turn-collision-warning-system',
        title: 'Blindspot Turn Collision Warning System',
        category: 'AI & Vision',
        year: '2026',
        role: 'Computer Vision, Fusion Engine & Ground Calibration',
        summary:
          'Multi-modal camera and mmWave coordinate radar (LD2450) sensor fusion prototype that protects pedestrians and cyclists in heavy-vehicle blind spots.',
        content:
          "## Overview\nBlindspot is a Software Engineering 1 capstone prototype designed to detect vulnerable road users in the near-side danger zone (1–4 m) of trucks and buses.\n\n## My Contribution\n- Built the real-time OpenCV/YOLO person detection pipeline and foot-contact ground-point estimation.\n- Calibrated the USB camera and HLK-LD2450 mmWave radar onto a shared 2D floor coordinate frame using planar homography.\n- Engineered the spatial–temporal track association engine (distance < 0.5 m, sync < 150 ms) with fail-visible safety states so occluded sensors never falsely report Clear.\n\n## Research & Evaluation\nBenchmarks Camera-only, Radar-only, and Combined Fusion modes across recall, false-alarm rate, availability, and end-to-end latency on staged walking trials driven by an ESP32 physical warning rig.",
        tech_stack: ['Python', 'OpenCV', 'YOLO', 'Planar Homography', 'ESP32', 'mmWave LD2450'],
        cover_image: 'uploads/project_blindspot_cover.svg',
        gallery: [],
        live_url: '',
        repo_url: '',
        featured: 1,
        status: 'published',
        sort_order: 1,
      },
      {
        slug: 'cc105-diabetes-ml-pipeline',
        title: 'CC105 Diabetes ML Pipeline & Clinical Web App',
        category: 'AI & Vision',
        year: '2026',
        role: 'ML Engineer & Full-Stack Developer',
        summary:
          'End-to-end machine learning pipeline trained on a 100K-row clinical dataset with SMOTE class balancing, Recall-focused evaluation, and Django web deployment.',
        content:
          "## Overview\nAn end-to-end predictive modeling system built on a 100,000-row Kaggle diabetes dataset, designed from raw cleaning through live web inference.\n\n## Pipeline Architecture\n- **Data Preparation:** Cleaned anomalies and addressed severe ~91/9 class imbalance using SMOTE.\n- **Exploratory Analysis:** Produced 8+ diagnostic visualization types to uncover feature correlations and risk distributions.\n- **Model Benchmarking:** Trained and compared Logistic Regression, Random Forest, XGBoost, and baseline classifiers, prioritizing Recall for medical screening safety.\n- **Deployment:** Wrapped the winning model in a Django + Bootstrap 5 web application accepting 8 patient features and returning instant probability and risk-tier indicators.",
        tech_stack: ['Python', 'Scikit-Learn', 'XGBoost', 'SMOTE', 'Django', 'Bootstrap 5'],
        cover_image: 'uploads/project_diabetes_ml_cover.svg',
        gallery: [],
        live_url: '',
        repo_url: '',
        featured: 1,
        status: 'published',
        sort_order: 2,
      },
      {
        slug: 'home-culinary-wordpress-platform',
        title: 'Home Culinary Custom WordPress Platform',
        category: 'Web & CMS',
        year: '2026',
        role: 'WordPress & PHP Theme Engineer',
        summary:
          'Bespoke WordPress theme featuring a 5-step AJAX enrollment flow, role-specific admin dashboards, branded SMTP notifications, and zero-touch theme auto-bootstrap.',
        content:
          "## Overview\nA custom-engineered WordPress theme built for a culinary school to replace fragmented forms with a cohesive enrollment and operations portal.\n\n## Key Systems Engineered\n- **5-Step AJAX Enrollment:** Multi-part form with inline validation, animated error feedback, nonce verification, and custom post type persistence.\n- **Branded Email Automation:** Configured WP Mail SMTP (TLS/587) with custom HTML templates dynamically pulling school branding from the Customizer.\n- **Auto-Bootstrap Engine:** Activating the theme automatically provisions 8 core pages, 12 default course listings, navigation menus, and static front-page routing.\n- **Role Dashboards:** Tailored views for Administrators, Content Editors, and Enrollment Managers.",
        tech_stack: ['PHP', 'WordPress', 'Vanilla JS', 'AJAX', 'HTML5', 'CSS3', 'SMTP'],
        cover_image: 'uploads/project_home_culinary_cover.png',
        gallery: ['uploads/project_home_culinary_1.png', 'uploads/project_home_culinary_2.png'],
        live_url: '',
        repo_url: '',
        featured: 1,
        status: 'published',
        sort_order: 3,
      },
      {
        slug: 'the-social-manila-bakehouse',
        title: 'The Social Manila Bakehouse Storefront',
        category: 'Web & CMS',
        year: '2026',
        role: 'Frontend Developer & UI Implementation',
        summary:
          'Editorial e-commerce storefront prototype for ordering artisan baked goods for pickup and delivery, crafted in vanilla HTML, CSS, and JavaScript.',
        content:
          "## Overview\nA brand-aligned storefront prototype built for The Social Manila Bakehouse, translating brand typography and custom doodle illustrations into a responsive ordering experience.\n\n## Highlights\n- Built with pure semantic HTML, custom CSS layout architecture, and vanilla JavaScript without heavy framework overhead.\n- Designed pickup and delivery ordering flows aligned with the brand's existing product catalog.\n- Structured for clean handoff to production commerce platforms.",
        tech_stack: ['HTML5', 'Vanilla CSS', 'JavaScript', 'Responsive UI'],
        cover_image: 'uploads/project_bakehouse_cover.jpg',
        gallery: ['uploads/project_bakehouse_1.png', 'uploads/project_bakehouse_2.png'],
        live_url: '',
        repo_url: '',
        featured: 0,
        status: 'published',
        sort_order: 4,
      },
    ],
    achievements: [
      {
        title: 'Completed 11-Week Technical Internship at ITMonsters',
        issuer: 'ITMonsters',
        category: 'Milestone',
        year: '2026',
        description:
          'Delivered production web features, responsive layouts, and weekly documented engineering milestones across an 11-week software internship.',
        proof_url: 'https://asddfass.github.io/portfolio/',
        sort_order: 1,
      },
      {
        title: 'Shipped End-to-End 100K-Row Medical ML Pipeline',
        issuer: 'CC105 Machine Learning',
        category: 'Academic',
        year: '2026',
        description:
          'Built, evaluated, and deployed a Recall-optimized diabetes risk prediction web application from raw dataset to Django production interface.',
        proof_url: '',
        sort_order: 2,
      },
      {
        title: 'Computer Vision & Sensor Fusion Lead — Blindspot SE1',
        issuer: 'BSCS Software Engineering 1',
        category: 'Capstone',
        year: '2026',
        description:
          'Architected the planar homography calibration and real-time camera–mmWave radar fusion engine for heavy-vehicle blindspot safety.',
        proof_url: '',
        sort_order: 3,
      },
    ],
    experiences: [
      {
        organization: 'ITMonsters',
        role: 'Web Development Intern',
        period: '11-Week Internship',
        summary:
          'Built responsive frontend interfaces, refined UI/UX systems, and documented weekly technical deliverables in a fast-paced team environment.',
        highlights: [
          'Engineered responsive layouts and interactive components using semantic HTML, CSS, and vanilla JavaScript.',
          'Maintained a structured 11-week engineering log tracking daily tasks, architecture choices, and shipped improvements.',
          'Collaborated on production web workflows, version control hygiene, and cross-device QA testing.',
        ],
        sort_order: 1,
      },
      {
        organization: 'BS Computer Science',
        role: 'Undergraduate Student & Project Lead',
        period: 'Present',
        summary:
          'Focusing on software engineering, machine learning, computer vision, and full-stack web architecture.',
        highlights: [
          'Led Computer Vision, Fusion Engine, and Ground Calibration for the Blindspot Turn Collision Warning System (SE1).',
          'Designed and deployed a full 6-stage ML pipeline and Django web app for CC105 Diabetes Prediction.',
          'Developed custom WordPress/PHP systems and zero-framework web applications for real client workflows.',
        ],
        sort_order: 2,
      },
    ],
    skill_groups: [
      {
        title: 'Frontend & Editorial UI',
        description:
          'Zero-framework precision layouts, responsive systems, and accessible micro-interactions.',
        skills: ['HTML5', 'Vanilla CSS3', 'CSS Grid & Flexbox', 'JavaScript (ES6+)', 'Responsive Design', 'UI Architecture'],
        sort_order: 1,
      },
      {
        title: 'Backend & CMS Engineering',
        description:
          'Portable serverless APIs, custom WordPress themes, and embedded/cloud SQLite databases.',
        skills: ['Node.js Serverless', 'Turso / SQLite', 'PHP 8+', 'WordPress Theme Dev', 'Django', 'REST / AJAX APIs'],
        sort_order: 2,
      },
      {
        title: 'AI & Computer Vision',
        description:
          'Applied machine learning pipelines, object detection, and multi-sensor calibration.',
        skills: ['Python', 'OpenCV', 'YOLO', 'Scikit-Learn', 'XGBoost', 'Planar Homography'],
        sort_order: 3,
      },
      {
        title: 'Hardware & Workflow',
        description:
          'Embedded telemetry prototyping, version control, and cloud deployment tooling.',
        skills: ['ESP32 / UART', 'mmWave Radar (LD2450)', 'Git & GitHub', 'Vercel Cloud', 'Obsidian Knowledge Ops'],
        sort_order: 4,
      },
    ],
  };
}
