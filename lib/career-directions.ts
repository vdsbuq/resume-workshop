import directions from '@/data/career-directions.json';
import catalog from '@/data/majors.json';

export {directions};

// Prefer the most specific rule available. IDs are shared by the UI and collector.
const bySubject: Record<string, string[]> = {
  '01': ['media', 'education', 'research'],
  '02': ['finance', 'data', 'research'],
  '03': ['admin', 'research', 'legal'],
  '04': ['education', 'operations', 'research'],
  '05': ['media', 'operations', 'education'],
  '06': ['culture', 'media', 'education'],
  '07': ['data', 'research', 'education'],
  '08': ['mechanical', 'testing', 'data'],
  '09': ['agriculture', 'environment', 'supply'],
  '10': ['health', 'data', 'research'],
  '12': ['admin', 'operations', 'data'],
  '13': ['design', 'video', 'media'],
  '14': ['embedded', 'algorithm', 'data'],
};

const byGroup: Record<string, string[]> = {
  '0204': ['sales', 'ecommerce', 'supply', 'language'],
  '0301': ['legal', 'admin'],
  '0303': ['research', 'hr', 'admin'],
  '0402': ['sports', 'education', 'operations'],
  '0502': ['language', 'ecommerce', 'operations', 'sales'],
  '0503': ['media', 'operations', 'video'],
  '0701': ['data', 'algorithm', 'research'],
  '0702': ['embedded', 'energy', 'data'],
  '0703': ['materials', 'environment', 'health'],
  '0704': ['data', 'algorithm', 'education'],
  '0705': ['gis', 'environment', 'data'],
  '0706': ['environment', 'data', 'gis'],
  '0707': ['environment', 'gis', 'data'],
  '0708': ['gis', 'data', 'environment'],
  '0709': ['gis', 'environment', 'energy'],
  '0710': ['health', 'agriculture', 'environment'],
  '0711': ['research', 'education', 'hr'],
  '0712': ['data', 'algorithm', 'research'],
  '0802': ['mechanical', 'embedded', 'testing'],
  '0803': ['embedded', 'mechanical', 'testing'],
  '0804': ['materials', 'energy', 'mechanical'],
  '0805': ['energy', 'mechanical', 'environment'],
  '0806': ['energy', 'embedded', 'mechanical'],
  '0807': ['embedded', 'testing', 'mechanical'],
  '0808': ['mechanical', 'embedded', 'testing'],
  '0809': ['frontend', 'backend', 'testing'],
  '0810': ['construction', 'gis', 'environment'],
  '0811': ['construction', 'environment', 'gis'],
  '0812': ['gis', 'construction', 'data'],
  '0813': ['materials', 'energy', 'environment'],
  '0814': ['gis', 'construction', 'environment'],
  '0815': ['energy', 'materials', 'environment'],
  '0816': ['materials', 'design', 'supply'],
  '0817': ['materials', 'supply', 'design'],
  '0818': ['supply', 'gis', 'data'],
  '0819': ['mechanical', 'construction', 'energy'],
  '0820': ['mechanical', 'embedded', 'testing'],
  '0822': ['energy', 'materials', 'environment'],
  '0823': ['agriculture', 'mechanical', 'gis'],
  '0824': ['agriculture', 'materials', 'environment'],
  '0825': ['environment', 'gis', 'materials'],
  '0826': ['health', 'embedded', 'testing'],
  '0827': ['agriculture', 'materials', 'supply'],
  '0828': ['construction', 'gis', 'design'],
  '0829': ['environment', 'construction', 'admin'],
  '0830': ['health', 'agriculture', 'materials'],
  '0831': ['data', 'testing', 'admin'],
  '0902': ['environment', 'agriculture', 'gis'],
  '1201': ['product', 'data', 'operations'],
  '1202': ['sales', 'operations', 'ecommerce', 'product'],
  '1203': ['agriculture', 'supply', 'ecommerce'],
  '1205': ['admin', 'culture', 'media'],
  '1206': ['supply', 'data', 'operations'],
  '1207': ['supply', 'mechanical', 'data'],
  '1208': ['ecommerce', 'operations', 'sales', 'supply'],
  '1209': ['tourism', 'operations', 'sales'],
  '1301': ['culture', 'media', 'operations'],
  '1302': ['video', 'education', 'operations'],
  '1303': ['video', 'media', 'game'],
  '1305': ['design', 'product', 'operations'],
};

// Degrees that lead to different roles from the rest of their group.
const byMajor = new Map<string, string[]>();
function prefer(names: string[], ...roles: string[]) {
  for (const name of names) byMajor.set(name, roles);
}
prefer(['新闻传播', '汉语言文学', '汉语言'], 'media', 'education', 'operations', 'admin');
prefer(['秘书学', '档案学', '行政管理', '公共事业管理'], 'admin', 'hr');
prefer(['手语翻译'], 'language', 'education');
prefer(['汉语国际教育'], 'education', 'language', 'media');
prefer(['文物保护技术', '古典文献学'], 'culture', 'materials', 'media');
prefer(['工业设计', '智能交互设计', '设计学', '动画'], 'design', 'product', 'video');
prefer(['影视摄影与制作', '电影制作', '广播电视编导'], 'video', 'media', 'design');
prefer(['游戏艺术设计', '虚拟现实技术'], 'game', 'design', 'frontend');
prefer(['物联网工程', '电子与计算机工程', '集成电路科学与工程'], 'embedded', 'backend', 'testing');
prefer(['信息安全', '网络空间安全', '网络工程', '密码科学与技术'], 'backend', 'testing', 'frontend');
prefer(['大数据管理与应用', '信息资源管理', '数据资源与数据智能', '经济统计学', '数字经济'], 'data', 'product', 'finance');
prefer(['人工智能', '智能科学与技术', '数据科学与大数据技术', '商业人工智能'], 'data', 'algorithm', 'testing');
prefer(['智能医学工程', '生物医药数据科学', '智能影像工程', '医学信息工程', '生物统计学', '脑机科学与技术'], 'health', 'data', 'algorithm');
prefer(['医工学', '医疗器械与装备工程'], 'health', 'embedded', 'mechanical');
prefer(['制药工程'], 'health', 'materials');
prefer(['未来机器人', '具身智能', '机器人工程'], 'mechanical', 'algorithm', 'embedded');
prefer(['智慧城市与空间规划', '深地科学与工程', '土地资源管理'], 'gis', 'construction', 'environment');
prefer(['碳中和科学与工程', '资源与环境经济学', '资源环境审计'], 'environment', 'energy', 'finance');
prefer(['能源经济', '新能源汽车工程'], 'energy', 'mechanical', 'finance');
prefer(['工程管理', '工程造价', '工程审计', '房地产开发与管理'], 'construction', 'finance', 'supply');
prefer(['计算金融', '会计学', '财务管理', '审计学', '资产评估', '内部审计', '财务会计教育', '医疗保险'], 'finance', 'data');
prefer(['人力资源管理', '劳动与社会保障', '人才发展与管理', '劳动关系'], 'hr', 'admin');
prefer(['体育经济与管理'], 'sports', 'operations', 'sales');
prefer(['健康服务与管理', '医疗产品管理', '养老服务管理'], 'health', 'operations', 'admin');
prefer(['文化产业管理'], 'culture', 'operations', 'media');

export const majorGroups = catalog.map(group => {
  const code = group.entries[0][0];
  return {
    ...group,
    majors: group.entries.map(([, name]) => name),
    directions: byGroup[code.slice(0,4)] ?? bySubject[code.slice(0,2)],
  };
});
export const subjects = [...new Set(majorGroups.map(group => group.subject))];
export const majorList = majorGroups.flatMap(group => group.entries.map(([code, name]) => ({
  code, name, group: group.label, subject: group.subject,
  directions: byMajor.get(name) ?? group.directions,
})));
const index = new Map(majorList.map(item => [item.name, item]));
// These two broad labels were selectable in v1 backups.
export const majors = ['未选择 / 跨专业探索', ...index.keys(), '新闻传播', '设计学', '其他专业'];

const aliases = new Map(Object.entries({
  计科:'计算机科学与技术', cs:'计算机科学与技术', 软工:'软件工程', 信管:'信息管理与信息系统',
  大数管:'大数据管理与应用', 大数据管理:'大数据管理与应用', 数科:'数据科学与大数据技术',
  大数据:'数据科学与大数据技术', ai:'人工智能', 数学:'数学与应用数学',
  电气:'电气工程及其自动化', 电信:'电子信息工程', 网安:'网络空间安全', 机设:'机械设计制造及其自动化',
  网新:'网络与新媒体', 汉语言:'汉语言文学', 新传:'新闻学', 人资:'人力资源管理',
  国贸:'国际经济与贸易', 财管:'财务管理', 电商:'电子商务', 工商:'工商管理',
  视传:'视觉传达设计', 数媒:'数字媒体艺术', 环设:'环境设计', gis:'地理信息科学', 文博:'文物与博物馆学',
  临床:'临床医学', 口腔:'口腔医学', 护理:'护理学', 土木:'土木工程', 学前:'学前教育',
}));

export function searchMajors(query: string) {
  const term = query.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');
  if (!term) return [];
  const alias = aliases.get(term);
  const score = (item: typeof majorList[number]) => {
    if (item.name === term || item.code.toLowerCase() === term) return 0;
    if (item.name === alias || item.name.startsWith(term) || item.code.toLowerCase().startsWith(term)) return 1;
    if (item.name.includes(term)) return 2;
    if (item.group.includes(term) || item.subject === term) return 3;
    return 4;
  };
  return majorList.filter(item => score(item) < 4).sort((a,b) => score(a) - score(b));
}

export function suggestedDirections(major: string) {
  return index.get(major)?.directions ?? byMajor.get(major) ?? [];
}

// A shared direction can contain very different jobs, e.g. nursing and pharmaceutical sales.
// Use shorter terms only for ordering, never for the explicit mention shown on the listing.
const focusTerms = new Map(Object.entries({
  护理学: '护理', 助产学: '助产', 临床医学: '临床', 康复治疗学: '康复',
  文物与博物馆学: '博物馆', 心理学: '心理', 应用心理学: '心理',
  地理信息科学: 'GIS', 食品科学与工程: '食品', 食品质量与安全: '食品',
  酒店管理: '酒店', 旅游管理: '旅游', 园艺: '园艺', 农学: '农业',
  建筑学: '建筑', 土木工程: '土木', 材料科学与工程: '材料',
  电气工程及其自动化: '电气', 新能源科学与工程: '新能源',
  数据科学与大数据技术: '数据分析', 大数据管理与应用: '数据分析',
  跨境电子商务: '跨境', 电子商务: '电商', 游戏艺术设计: '游戏',
}));

export function majorRelevance(major: string, title: string, requirements: string) {
  if (!suggestedDirections(major).length) return 0;
  if (requirements.includes(major) || title.includes(major)) return 2;
  const term = focusTerms.get(major);
  return term && title.includes(term) ? 1 : 0;
}

export function classifyDirection(title: string) {
  return directions.find(direction =>
    direction.keywords.some(word => title.includes(word)) &&
    !direction.exclude?.some(word => title.includes(word))
  )?.id ?? '';
}
export function directionLabel(id:string){return id==='all'?'全部方向':directions.find(d=>d.id===id)?.label||'数据分析实习';}
