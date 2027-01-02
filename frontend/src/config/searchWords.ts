import type { Permission } from '../utils/permissions';

/**
 * V117 (FR-117-05, FR-117-06): the words people use for a page or an action, beside its name in both languages, so
 * Search finds it whatever language is on. The words only help to find it; the line always shows the name (BR-117-2).
 * searchWords.test.ts fails when a page has fewer than two words, or when a Khmer name differs from i18n/km.ts.
 * The Khmer words are drafts (docs/km-review-v117.csv).
 */
export type SearchWords = {
  /** The Khmer name, the same as in i18n/km.ts. */
  km: string;
  /** English words, with a comma between them. */
  en: string;
  /** Khmer words, with a comma between them. */
  kh: string;
};

/** Every page of the menu, the Vision Map tabs and the account menu, by its address there. */
export const PAGE_WORDS: Record<string, SearchWords> = {
  '/today': { km: 'ថ្ងៃនេះ', en: 'my day, daily plan, habits, to do today', kh: 'ផែនការប្រចាំថ្ងៃ, ទម្លាប់' },
  '/tasks': { km: 'កិច្ចការ', en: 'to do, todo, board, kanban, this week, archive', kh: 'ការងារត្រូវធ្វើ, ក្តារ, បណ្ណសារ' },
  '/': { km: 'ផ្ទាំងគ្រប់គ្រង', en: 'home, overview, progress, statistics', kh: 'ទំព័រដើម, វឌ្ឍនភាព, ស្ថិតិ' },
  '/my-situation': { km: 'ស្ថានភាពរបស់ខ្ញុំ', en: 'resume, cv, background, current role, skills, about me', kh: 'ប្រវត្តិរូបសង្ខេប, ប្រវត្តិ, តួនាទីបច្ចុប្បន្ន, ជំនាញ' },
  '/vision-areas': { km: 'ផ្នែកចក្ខុវិស័យ', en: 'life areas, categories', kh: 'ផ្នែកជីវិត, ប្រភេទ' },
  '/dreams': { km: 'ក្តីស្រមៃ', en: 'wishes, vision, archive', kh: 'បំណងប្រាថ្នា, បណ្ណសារ' },
  '/goals': { km: 'គោលដៅ', en: 'targets, objectives, archive', kh: 'គោលបំណង, បណ្ណសារ' },
  '/steps': { km: 'ជំហាន', en: 'milestones, stages, actions', kh: 'ដំណាក់កាល, សកម្មភាព' },
  '/vision-map': { km: 'ផែនទីចក្ខុវិស័យ', en: 'tree, plan, whole plan', kh: 'មែកធាង, ផែនការទាំងមូល' },
  '/vision-map/timeline': { km: 'បន្ទាត់ពេលវេលា', en: 'calendar, schedule, gantt, dates', kh: 'ប្រតិទិន, កាលវិភាគ, កាលបរិច្ឆេទ' },
  '/vision-map/roadmap': { km: 'ផែនទីផ្លូវ', en: 'path, route, next step', kh: 'ផ្លូវ, ជំហានបន្ទាប់' },
  '/vision-map/report': { km: 'របាយការណ៍គ្រប់គ្រង', en: 'print, pdf, share, plan health', kh: 'បោះពុម្ព, ចែករំលែក, សុខភាពផែនការ' },
  '/vision-map/reports': { km: 'របាយការណ៍', en: 'saved reports, drafts, final reports', kh: 'របាយការណ៍ដែលបានរក្សាទុក, សេចក្តីព្រាង' },
  '/build-my-plan': { km: 'កសាងផែនការរបស់ខ្ញុំ', en: 'guide, start here, plan builder', kh: 'មគ្គុទេសក៍, ចាប់ផ្តើមនៅទីនេះ' },
  '/plan': { km: 'បញ្ជីត្រួតពិនិត្យផែនការ', en: 'checks, what is missing', kh: 'អ្វីដែលខ្វះ, ពិនិត្យផែនការ' },
  '/obstacles': { km: 'ឧបសគ្គ', en: 'blockers, problems, stuck, blocked', kh: 'បញ្ហា, ជាប់គាំង' },
  '/who-can-help': { km: 'អ្នកណាអាចជួយបាន', en: 'people, partners, helpers, resources, contacts, mentors', kh: 'មនុស្ស, ដៃគូ, អ្នកជួយ, ធនធាន' },
  '/communication': { km: 'សំណើ', en: 'messages, follow up, email, ask for help', kh: 'សារ, តាមដាន, សុំជំនួយ' },
  '/reviews?type=WEEKLY': { km: 'ការពិនិត្យប្រចាំសប្តាហ៍', en: 'week, reflection', kh: 'សប្តាហ៍, ការឆ្លុះបញ្ចាំង' },
  '/reviews?type=MONTHLY': { km: 'ការពិនិត្យប្រចាំខែ', en: 'month, reflection', kh: 'ខែ, ការឆ្លុះបញ្ចាំង' },
  '/streamline': { km: 'សម្រួល', en: 'simplify, cut work, waste', kh: 'ធ្វើឱ្យងាយ, កាត់បន្ថយការងារ' },
  '/insights': { km: 'ការយល់ដឹង', en: 'progress, statistics, charts, trends', kh: 'វឌ្ឍនភាព, ស្ថិតិ, គំនូសតាង' },
  '/journal': { km: 'កំណត់ហេតុ', en: 'diary, gratitude, fears, notes', kh: 'សៀវភៅកំណត់ហេតុ, ការដឹងគុណ, ការភ័យខ្លាច' },
  '/daily-log': { km: 'កំណត់ហេតុប្រចាំថ្ងៃ', en: 'diligence, morning, evening', kh: 'ភាពឧស្សាហ៍, ពេលព្រឹក, ពេលល្ងាច' },
  '/verses': { km: 'បណ្ណាល័យខគម្ពីរ', en: 'bible, proverbs, scripture', kh: 'ព្រះគម្ពីរ, សុភាសិត' },
  '/character-log': { km: 'កំណត់ហេតុចរិតលក្ខណៈ', en: 'anger, honesty, virtues', kh: 'កំហឹង, ភាពស្មោះត្រង់' },
  '/relationship-log': { km: 'កំណត់ហេតុទំនាក់ទំនង', en: 'family, conflict, friends', kh: 'គ្រួសារ, ជម្លោះ, មិត្តភក្តិ' },
  '/profile-assessment': { km: 'ការវាយតម្លៃប្រវត្តិរូប', en: 'test, quiz, about me', kh: 'តេស្ត, អំពីខ្ញុំ' },
  '/modules': { km: 'ផ្លូវមេរៀន', en: 'modules, lessons, course, sessions, learn', kh: 'មេរៀន, វគ្គសិក្សា, រៀន' },
  '/strengths': { km: 'ចំណុចខ្លាំង និងចន្លោះខ្វះ', en: 'skills, talents, weaknesses', kh: 'ជំនាញ, ទេពកោសល្យ, ចំណុចខ្សោយ' },
  '/setbacks': { km: 'ការបរាជ័យ និងការសាកល្បង', en: 'failures, mistakes, try again', kh: 'កំហុស, ព្យាយាមម្តងទៀត' },
  '/work-style': { km: 'របៀបធ្វើការ', en: 'personality, type, how I work', kh: 'បុគ្គលិកលក្ខណៈ, ប្រភេទ' },
  '/assessment': { km: 'ការវាយតម្លៃច្រវាក់', en: 'chains, limits, test', kh: 'ដែនកំណត់, តេស្ត' },
  '/chain-plans': { km: 'ផែនការច្រវាក់', en: 'break chains, practice', kh: 'បំបែកច្រវាក់, ការអនុវត្ត' },
  '/criticism-log': { km: 'កំណត់ហេតុការរិះគន់', en: 'feedback, remarks', kh: 'មតិកែលម្អ, ការកត់សម្គាល់' },
  '/passion-check': { km: 'ការពិនិត្យចំណង់ចំណូលចិត្ត', en: 'motivation, energy, enthusiasm', kh: 'ការលើកទឹកចិត្ត, ថាមពល' },
  '/coach': { km: 'ការណែនាំ', en: 'participants, my cohorts, clients', kh: 'អ្នកចូលរួម, ក្រុមរបស់ខ្ញុំ' },
  '/dream-coach': { km: 'ជំនួយការ', en: 'dream coach, ask the coach, ai, help, chat, question', kh: 'គ្រូបង្វឹកក្តីស្រមៃ, សួរគ្រូបង្វឹក, ជំនួយ, សំណួរ' },
  '/settings/account': { km: 'គណនី', en: 'settings, my name, email, profile', kh: 'ការកំណត់, ឈ្មោះរបស់ខ្ញុំ, អ៊ីមែល' },
  '/settings/security': { km: 'សុវត្ថិភាព', en: 'settings, password, passkey, fingerprint, devices', kh: 'ការកំណត់, ពាក្យសម្ងាត់, ស្នាមម្រាមដៃ' },
  '/settings/appearance': { km: 'រូបរាង', en: 'settings, dark mode, theme, colours, font, text size', kh: 'ការកំណត់, របៀបងងឹត, ពណ៌, ពុម្ពអក្សរ' },
  '/import-export': { km: 'នាំចូល / នាំចេញ', en: 'excel, download, upload, backup, spreadsheet', kh: 'អេក្សែល, ទាញយក, បម្រុងទុក' },
  '/shared-by-me': { km: 'ដែលខ្ញុំបានចែករំលែក', en: 'share, links, sharing', kh: 'ចែករំលែក, តំណ' },
  '/issue-reports': { km: 'របាយការណ៍បញ្ហា', en: 'bug, problem, error, support', kh: 'កំហុស, បញ្ហា, ជំនួយបច្ចេកទេស' },
  // For people with the right.
  '/settings/users': { km: 'អ្នកប្រើប្រាស់', en: 'accounts, members, invite', kh: 'សមាជិក, អញ្ជើញ' },
  '/settings/roles': { km: 'តួនាទី', en: 'permissions, rights', kh: 'សិទ្ធិ, ការអនុញ្ញាត' },
  '/settings/security-access': { km: 'ការចូលប្រើសុវត្ថិភាព', en: 'sign-in methods, google sign-in', kh: 'វិធីចូលគណនី, ចូលតាម Google' },
  '/settings/cohorts': { km: 'ក្រុមសិក្សា', en: 'groups, classes', kh: 'ក្រុម, ថ្នាក់' },
  '/settings/ai': { km: 'ការកំណត់ AI', en: 'assistant settings, model, limits', kh: 'ការកំណត់ជំនួយការ, ដែនកំណត់' },
  '/settings/bible': { km: 'ការកំណត់ព្រះគម្ពីរ', en: 'youversion, api key, khmer bible, proverbs', kh: 'កូនសោ, ព្រះគម្ពីរ, សុភាសិត' },
  '/settings/security-log': { km: 'កំណត់ហេតុសុវត្ថិភាព', en: 'audit, events, sign-ins', kh: 'សវនកម្ម, ព្រឹត្តិការណ៍' },
  '/settings/growth-metrics': { km: 'រង្វាស់កំណើន', en: 'statistics, figures', kh: 'ស្ថិតិ, តួលេខ' },
  '/settings/two-factor': { km: 'ការចូលពីរជំហាន', en: 'two-factor, 2fa, codes', kh: 'កត្តាពីរ, លេខកូដ' },
};

/** FR-117-09: pages that are in no menu. `name` is the name of the page in config/pageNames.ts. */
export const OTHER_PAGES: ({ to: string; name: string; permission?: Permission } & SearchWords)[] = [
  { to: '/steps/undated', name: 'Items with no date', km: 'ធាតុដែលគ្មានកាលបរិច្ឆេទ', en: 'undated, missing dates, steps with no date', kh: 'គ្មានថ្ងៃ, ខ្វះកាលបរិច្ឆេទ' },
  { to: '/reviews/history', name: 'Past reviews', km: 'ការពិនិត្យមុនៗ', en: 'earlier reviews, old reviews, history', kh: 'ការពិនិត្យចាស់ៗ, ប្រវត្តិ' },
  { to: '/connect/claude', name: 'Use VMS in Claude', km: 'ប្រើ VMS ក្នុង Claude', en: 'connector, ai, connect claude', kh: 'ឧបករណ៍ភ្ជាប់, ភ្ជាប់ Claude' },
  { to: '/settings/module-content', name: 'Module content', permission: 'MANAGE_MODULE_CONTENT', km: 'ខ្លឹមសារមេរៀន', en: 'edit lessons, edit modules', kh: 'កែមេរៀន, អត្ថបទមេរៀន' },
  { to: '/settings/interface-text', name: 'Interface text', permission: 'MANAGE_INTERFACE_TEXT', km: 'អត្ថបទផ្ទៃប្រើប្រាស់', en: 'translations, wording', kh: 'ការបកប្រែ, ពាក្យពេចន៍' },
];

/** What Search can start, in the order it shows. `to` opens a page with its form. */
export const CREATE_WORDS: ({ key: string; to: string; name: string } & SearchWords)[] = [
  { key: 'new-area', to: '/vision-areas?create=area', name: 'New vision area', km: 'ផ្នែកចក្ខុវិស័យថ្មី', en: 'add area, create area', kh: 'បន្ថែមផ្នែក, បង្កើតផ្នែក' },
  { key: 'new-dream', to: '/dreams?create=dream', name: 'New dream', km: 'ក្តីស្រមៃថ្មី', en: 'add dream, create dream', kh: 'បន្ថែមក្តីស្រមៃ, បង្កើតក្តីស្រមៃ' },
  { key: 'new-goal', to: '/goals?create=goal', name: 'New goal', km: 'គោលដៅថ្មី', en: 'add goal, create goal', kh: 'បន្ថែមគោលដៅ, បង្កើតគោលដៅ' },
  { key: 'new-step', to: '/steps?create=step', name: 'New step', km: 'ជំហានថ្មី', en: 'add step, create step', kh: 'បន្ថែមជំហាន, បង្កើតជំហាន' },
  { key: 'new-task', to: '/tasks?create=task', name: 'New task', km: 'កិច្ចការថ្មី', en: 'add task, create task', kh: 'បន្ថែមកិច្ចការ, បង្កើតកិច្ចការ' },
  { key: 'new-partner', to: '/partners?create=partner', name: 'New partner', km: 'ដៃគូថ្មី', en: 'add partner, create partner, new person', kh: 'បន្ថែមដៃគូ, មនុស្សថ្មី' },
  { key: 'new-obstacle', to: '/obstacles?create=obstacle', name: 'New obstacle', km: 'ឧបសគ្គថ្មី', en: 'add obstacle, create obstacle', kh: 'បន្ថែមឧបសគ្គ, បង្កើតឧបសគ្គ' },
  // FR-117-09: a page of its own, but what it does is start something.
  { key: 'new-streamline', to: '/streamline/new', name: 'New Streamline review', km: 'ការពិនិត្យសម្រួលថ្មី', en: 'start streamline, simplify', kh: 'ចាប់ផ្តើមសម្រួល, ធ្វើឱ្យងាយ' },
];

export const ACTION_WORDS = {
  blocked: { name: 'Blocked tasks', km: 'កិច្ចការជាប់គាំង', en: 'stuck tasks, waiting', kh: 'កិច្ចការដែលជាប់, រង់ចាំ' },
  customise: { name: 'Customise sidebar', km: 'រៀបចំរបារចំហៀង', en: 'customize, menu, pin, hide links', kh: 'ម៉ឺនុយ, ខ្ទាស់, លាក់តំណ' },
  logout: { name: 'Log out', km: 'ចាកចេញ', en: 'sign out, logout, leave', kh: 'ចេញពីគណនី, បិទគណនី' },
  shortcuts: { name: 'Keyboard shortcuts', km: 'ផ្លូវកាត់ក្តារចុច', en: 'help, keys, hotkeys', kh: 'ជំនួយ, គ្រាប់ចុច' },
} satisfies Record<string, { name: string } & SearchWords>;

/** V105 (FR-105-30): each topic of the settings pages. */
export const SETTING_WORDS: ({ page: 'appearance' | 'account'; id: string; name: string } & SearchWords)[] = [
  { page: 'appearance', id: 'reading', name: 'Reading', km: 'ការអាន', en: 'text size, high contrast, reduce motion, density', kh: 'ទំហំអក្សរ, ពណ៌ផ្ទុយខ្លាំង, កាត់បន្ថយចលនា, ដង់ស៊ីតេ' },
  { page: 'appearance', id: 'theme', name: 'Theme and mode', km: 'រចនាបថ និងរបៀប', en: 'dark mode, light mode, theme', kh: 'របៀបងងឹត, របៀបភ្លឺ, រចនាបថ' },
  { page: 'appearance', id: 'colours', name: 'Colours', km: 'ពណ៌', en: 'accent, background, picture, colors', kh: 'ពណ៌រំលេច, ផ្ទៃខាងក្រោយ, រូបភាព' },
  { page: 'appearance', id: 'font', name: 'Font', km: 'ពុម្ពអក្សរ', en: 'font, typeface', kh: 'ពុម្ពអក្សរ, ហ្វុន' },
  { page: 'appearance', id: 'style', name: 'Interface style', km: 'រចនាប័ទ្មផ្ទៃប្រើប្រាស់', en: 'interface style, corners, classic, glass', kh: 'រចនាប័ទ្មចំណុចប្រទាក់, ជ្រុង' },
  { page: 'appearance', id: 'menu', name: 'Menu and tools', km: 'ម៉ឺនុយ និងឧបករណ៍', en: 'sidebar, wisdom tools', kh: 'របារចំហៀង, ឧបករណ៍ប្រាជ្ញា' },
  { page: 'account', id: 'language', name: 'Language', km: 'ភាសា', en: 'language, khmer, english', kh: 'ភាសា, ខ្មែរ, អង់គ្លេស' },
  { page: 'account', id: 'reminders', name: 'Reminders', km: 'ការរំលឹក', en: 'reminders, notifications, email', kh: 'ការរំលឹក, ការជូនដំណឹង, អ៊ីមែល' },
  { page: 'account', id: 'time', name: 'Time for your plans', km: 'ពេលវេលាសម្រាប់ផែនការរបស់អ្នក', en: 'hours, work days', kh: 'ម៉ោង, ថ្ងៃធ្វើការ' },
  { page: 'account', id: 'role', name: 'Role and cohort', km: 'តួនាទី និងក្រុម', en: 'role, cohort, coach', kh: 'តួនាទី, ក្រុម, គ្រូបង្វឹក' },
  { page: 'account', id: 'assistant', name: 'AI and connected apps', km: 'AI និងកម្មវិធីដែលបានភ្ជាប់', en: 'ai, assistant, connected apps, claude', kh: 'ជំនួយការ, កម្មវិធីដែលបានភ្ជាប់' },
  { page: 'account', id: 'signin', name: 'Sign-in', km: 'ការចូលគណនី', en: 'sign-in, password, security', kh: 'ចូលគណនី, ពាក្យសម្ងាត់, សុវត្ថិភាព' },
  { page: 'account', id: 'data', name: 'Your data', km: 'ទិន្នន័យរបស់អ្នក', en: 'export, download, backup', kh: 'នាំចេញ, ទាញយក, បម្រុងទុក' },
  { page: 'account', id: 'delete', name: 'Delete your account', km: 'លុបគណនីរបស់អ្នក', en: 'delete account, close account', kh: 'លុបគណនី, បិទគណនី' },
];

export const wordsOf = ({ en, kh }: Pick<SearchWords, 'en' | 'kh'>) => `${en}, ${kh}`.split(',').map((word) => word.trim());
