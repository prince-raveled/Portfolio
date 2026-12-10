/*
 * Everything the page says, in one place. Text is taken from the current
 * portfolio (princeportfolio2026.vercel.app) so the two never disagree.
 *
 * Each timeline entry owns a sticker on the bacterium: `x` is the position along
 * the body (-2.25 rear pole … 2.25 front pole) and `theta` the angle around it
 * (0 = top, PI/2 = facing the viewer, PI = underneath). The camera visits the
 * stickers in this order as the reader scrolls.
 */

export const PROFILE = {
  name: 'Prince Kumar',
  kicker: 'Bioinformatics · Data · Visual Craft',
  lede:
    'A bioinformatics student who paints in code, cameras, and 3D, building quietly at the crossroads of biology, data, and imagination.',
  now: 'Now designing a genome-resolved map of antibiotic-resistance genes in gut samples',
  location: 'Thanjavur, India',
  email: 'princeatspace@gmail.com',
  phone: '+91 85210 32704',
  phoneHref: 'tel:+918521032704',
  github: 'https://github.com/prince-raveled',
  linkedin: 'https://linkedin.com/in/prince-kumar-392b28353/',
  resumeResearch: 'resume/Prince-Kumar-Resume-Research.pdf',
  resumeSoftware: 'resume/Prince-Kumar-Resume-Software-Data.pdf',
  stats: [
    { value: '3rd', label: 'of 140+ teams · TEJAS 2026' },
    { value: '1st', label: 'author poster · AIxLife 2026' },
    { value: '8.49', label: 'CGPA · B.Tech' },
  ],
}

export type Sticker = {
  /** Lines of text on the sticker; the first is set larger. */
  lines: string[]
  /** Fill and ink colours. */
  fill: string
  ink: string
  /** A small glyph drawn above the text. */
  glyph?: 'trophy' | 'dna' | 'camera' | 'cube' | 'network' | 'poster' | 'cap'
  shape?: 'round' | 'pill' | 'badge'
  x: number
  theta: number
  /** Sticker size in body units. */
  size: number
  /** Slight tilt, in radians, so they look hand-placed. */
  tilt: number
}

export type TimelineEntry = {
  period: string
  title: string
  place: string
  points: string[]
  tags?: string[]
  sticker: Sticker
}

export const TIMELINE: TimelineEntry[] = [
  {
    period: 'Since Aug 2024 · graduating 2028',
    title: 'B.Tech in Bioinformatics',
    place: 'SASTRA Deemed University',
    points: [
      'CGPA 8.49 / 10 · Semester 4 SGPA 8.87, 3rd year.',
      'Molecular biology, genomics, proteomics, algorithms in bioinformatics, databases, Linux and machine learning.',
    ],
    sticker: { lines: ['SASTRA', 'B.Tech · 2028'], fill: '#1f3b2c', ink: '#f4efe0', glyph: 'cap', shape: 'round', x: -1.55, theta: 1.05, size: 0.62, tilt: -0.18 },
  },
  {
    period: 'Sep 2025 to Sep 2026',
    title: '3D Artist',
    place: '300dpi Design Club, SASTRA',
    points: [
      'Modelled, lit, textured and rendered 3D assets in Blender for university events, posters and digital media.',
      'Worked with the club design team to turn creative concepts into finished visuals.',
    ],
    tags: ['Blender', 'Lighting', 'Rendering'],
    sticker: { lines: ['300dpi', 'Blender'], fill: '#f39a3b', ink: '#241405', glyph: 'cube', shape: 'badge', x: -0.45, theta: 0.55, size: 0.56, tilt: 0.22 },
  },
  {
    period: 'Since Dec 2025',
    title: 'Student Researcher',
    place: 'Dept. of Bioinformatics, SASTRA · with Dr. N.T. Devika',
    points: [
      'Compared SparCC association networks of healthy and diseased gut samples, with significance testing, visualisation and topology, on a Linux/HPC cluster.',
      'Built SG_consensus, a combined SILVA + Greengenes2 + GTDB reference; the reference choice changed the inferred network.',
      'Built a reproducible shotgun metagenomics workflow: QC, host removal, MetaPhlAn 4 and HUMAnN, AMR and virulence screening, then SHAP-explained ML.',
    ],
    tags: ['SparCC', 'MetaPhlAn 4', 'HUMAnN', 'Linux/HPC'],
    sticker: { lines: ['Gut lab', 'SparCC · HPC'], fill: '#e9f1ff', ink: '#16233f', glyph: 'network', shape: 'pill', x: 0.35, theta: 1.55, size: 0.62, tilt: -0.08 },
  },
  {
    period: 'Since Jan 2026',
    title: 'Multimedia Designer',
    place: 'Photography & Media, DeNovo (SCBT student club)',
    points: [
      'Document technical workshops, seminars and webinars through event photography and visual coverage.',
      "Create visual content for the School of Chemical and Biotechnology's academic outreach.",
    ],
    tags: ['Photography', 'Visual design'],
    sticker: { lines: ['DeNovo', 'photo & media'], fill: '#ff8fa3', ink: '#3a0d17', glyph: 'camera', shape: 'round', x: 1.05, theta: 2.3, size: 0.5, tilt: 0.3 },
  },
  {
    period: 'April 2026',
    title: 'First-author poster',
    place: 'AIxLife 2026 International Conference, SASTRA',
    points: [
      'Impact of Reference Database Selection on Species-Level Microbiome Profiling, with N.T. Devika.',
      'Showed that the choice of reference database changes the inferred microbial network, and with it the biological story.',
    ],
    tags: ['QIIME 2', 'SILVA', 'Greengenes2', 'GTDB'],
    sticker: { lines: ['AIxLife', '1st author'], fill: '#fff3c9', ink: '#3b2a06', glyph: 'poster', shape: 'badge', x: -0.9, theta: 2.05, size: 0.56, tilt: -0.25 },
  },
  {
    period: 'October 2026',
    title: '3rd of 140+ teams · TEJAS 2026',
    place: 'AI hackathon by SASTRA ASCEND and Temenos',
    points: [
      'SynThera: searched 29,680 compounds in LINCS L1000 for approved drugs that reproduce what a workout does, for patients who cannot exercise.',
      'My first hackathon, pitched to the Temenos judging panel.',
    ],
    tags: ['LINCS L1000', 'MoTrPAC', 'Rank aggregation'],
    sticker: { lines: ['TEJAS', '3rd / 140+'], fill: '#ffd23f', ink: '#2a1f00', glyph: 'trophy', shape: 'round', x: 1.15, theta: 0.22, size: 0.58, tilt: 0.12 },
  },
]

export type Project = {
  year: string
  name: string
  kind: string
  summary: string
  facts: string[]
  stack: string
  image: string
  links: { label: string; href: string }[]
}

export const PROJECTS: Project[] = [
  {
    year: '2026 · Live web app',
    name: 'MicroVerse',
    kind: 'How robust are microbiome findings?',
    summary:
      'Runs one microbiome dataset through thousands of defensible analysis pipelines and labels each microbe from ROBUST to UNSTABLE.',
    facts: ['7 differential-abundance methods', 'Reproduced Tierney et al. (2022) across 8 cohorts', 'FastAPI · PostgreSQL · Docker · CI'],
    stack: 'Python · FastAPI · SciPy · statsmodels · PostgreSQL · Docker',
    image: 'works/proj-microverse.jpg',
    links: [
      { label: 'Live', href: 'https://stata-cluster.vercel.app/' },
      { label: 'Code', href: 'https://github.com/prince-raveled/STATA-Cluster' },
    ],
  },
  {
    year: '2026 · 3rd place at TEJAS',
    name: 'SynThera',
    kind: 'AI for drug discovery',
    summary:
      'Approved medicines that reproduce what a workout does: 18 exercise fingerprints from MoTrPAC matched against 29,680 compounds in LINCS L1000.',
    facts: ['4 scoring methods, Robust Rank Aggregation', 'A benefit index that separates adaptation from stress', '3rd of 140+ teams'],
    stack: 'Python · Pandas · LINCS L1000 · MoTrPAC · GSFM',
    image: 'works/proj-synthera.jpg',
    links: [
      { label: 'Live', href: 'https://syntheratejas.netlify.app/' },
      { label: 'Code', href: 'https://github.com/prince-raveled/SyntThera' },
      { label: 'Pitch deck', href: 'https://github.com/prince-raveled/SyntThera/blob/main/presentation/TEJAS019_SynThera_Finale.pdf' },
    ],
  },
  {
    year: '2026 · Research pipeline',
    name: 'ML-GutTIC',
    kind: 'Cross-cohort ML for disease-associated gut microbes',
    summary:
      'Asks whether a microbiome signal still holds in a cohort the model has never seen, with leakage-safe nested cross-validation.',
    facts: ['10 classifiers, 5 seeds, leave-one-study-out', 'AUROC 0.84 pooled, ≤ 0.72 on an unseen cohort', 'Cohort explained 23% of variation, disease 1.7%'],
    stack: 'Python · R · scikit-learn · SHAP · MMUPHin',
    image: 'works/proj-mlguttic.jpg',
    links: [{ label: 'Code', href: 'https://github.com/prince-raveled/ML-GutTIC' }],
  },
  {
    year: 'Since 2025 · ongoing',
    name: 'Gut Metagenome Pipeline',
    kind: 'Shotgun metagenomics on Linux/HPC',
    summary:
      'A modular, reproducible workflow, each stage in its own environment: QC, host-DNA removal, MetaPhlAn 4 and HUMAnN, then AMR and virulence screening.',
    facts: ['FastQC · fastp · Bowtie2', 'CARD/RGI · VFDB · mobile elements', 'Genome-resolved AMR is next'],
    stack: 'Linux/HPC · MetaPhlAn 4 · HUMAnN · Bowtie2 · CARD/RGI',
    image: 'works/proj-metagenome.jpg',
    links: [
      { label: 'Live guide', href: 'https://meta-hub-liard.vercel.app/' },
      { label: 'Code', href: 'https://github.com/prince-raveled/Meta-HUB' },
    ],
  },
  {
    year: '2026 · Deep learning',
    name: 'Keystone Taxa with a Neural ODE',
    kind: 'Dynamics of the gut community',
    summary:
      'A neural ODE that predicts gut community composition, then in-silico knockouts to see which genera most reshape the community.',
    facts: ['Batch-corrected Type 2 Diabetes profiles', 'Single-genus knockouts'],
    stack: 'Python · PyTorch · Neural ODE',
    image: 'works/proj-neuralode.jpg',
    links: [],
  },
  {
    year: '2025 · Team project',
    name: 'LEVEL UP',
    kind: 'Skill-based team matching',
    summary:
      'A platform that helps students form teams for research, projects and hackathons from complementary skills. I built the data model and matching logic.',
    facts: ['MongoDB data model', 'Real-time chat with Socket.IO'],
    stack: 'Node.js · Express · MongoDB · Socket.IO',
    image: 'works/proj-levelup.jpg',
    links: [{ label: 'Code', href: 'https://github.com/tejaabhinay/level_up' }],
  },
]

export const TOOLKIT: { group: string; items: string[] }[] = [
  { group: 'Bioinformatics', items: ['16S rRNA', 'Shotgun metagenomics', 'MetaPhlAn 4', 'HUMAnN', 'Bowtie2', 'FastQC · fastp · MultiQC', 'SparCC', 'CARD / RGI', 'VFDB'] },
  { group: 'Statistics & ML', items: ['CLR', 'ANCOM-BC', 'ALDEx2', 'DESeq2', 'PERMANOVA', 'scikit-learn', 'XGBoost', 'PyTorch', 'SHAP'] },
  { group: 'Code & data', items: ['Python', 'R', 'SQL', 'Bash', 'TypeScript', 'FastAPI', 'PostgreSQL', 'Docker', 'Linux / HPC'] },
  { group: 'Craft', items: ['Blender 3D', 'Photography', 'PyMOL', 'Data visualisation'] },
]

export const AWARDS = [
  { title: 'TEJAS 2026, 3rd Place', note: 'AI hackathon by SASTRA ASCEND and Temenos · 140+ teams' },
  { title: 'First-author poster', note: 'AIxLife 2026 International Conference, SASTRA' },
  { title: 'BioBattle: Survival of the Fittest', note: 'Participant · IIT Madras, 2025' },
  { title: 'SQL Associate', note: 'DataCamp, 2026', href: 'https://www.datacamp.com/certificate/SQA0010783152036' },
  { title: 'Relational Database Developer', note: 'freeCodeCamp, 2026', href: 'https://freecodecamp.org/certification/fcc-5321e75a-8049-46fb-8506-f410ee955e5f/relational-databases-v9' },
  { title: 'Data Analytics & Storage in Google Cloud', note: 'Coursera, 2026', href: 'https://coursera.org/verify/ILKATZ9MRDAD' },
]
