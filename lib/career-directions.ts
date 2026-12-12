import directions from '@/data/career-directions.json';
export {directions};
export const majorGroups = [
  {
    label: '计算机与软件',
    majors: ['计算机科学与技术', '软件工程', '网络工程', '信息安全', '网络空间安全', '数字媒体技术'],
    directions: ['frontend', 'backend', 'testing'],
  },
  {
    label: '数据与人工智能',
    majors: ['数据科学与大数据技术', '人工智能', '智能科学与技术', '大数据管理与应用'],
    directions: ['data', 'algorithm', 'testing'],
  },
  {
    label: '数学与统计',
    majors: ['统计学', '应用统计学', '经济统计学', '数学与应用数学', '信息与计算科学'],
    directions: ['data', 'algorithm', 'research'],
  },
  {
    label: '信息与工程管理',
    majors: ['信息管理与信息系统', '管理科学', '工程管理', '信息资源管理'],
    directions: ['product', 'data', 'operations'],
  },
  {
    label: '经济与金融',
    majors: ['经济学', '金融学', '金融工程', '金融科技', '财政学', '保险学', '投资学'],
    directions: ['finance', 'data', 'research'],
  },
  {
    label: '财会与审计',
    majors: ['会计学', '财务管理', '审计学', '税收学', '资产评估'],
    directions: ['finance', 'data'],
  },
  {
    label: '工商与贸易',
    majors: ['工商管理', '市场营销', '电子商务', '跨境电子商务', '国际经济与贸易', '国际商务', '商务经济学', '旅游管理', '会展经济与管理'],
    directions: ['sales', 'operations', 'product', 'supply'],
  },
  {
    label: '人事与行政',
    majors: ['人力资源管理', '劳动与社会保障', '行政管理', '公共事业管理', '秘书学', '档案学'],
    directions: ['admin', 'hr'],
  },
  {
    label: '中文与新闻传播',
    majors: ['汉语言文学', '汉语言', '新闻传播', '新闻学', '传播学', '网络与新媒体', '广告学', '广播电视学', '编辑出版学'],
    directions: ['media', 'operations', 'admin'],
  },
  {
    label: '外语与翻译',
    majors: ['英语', '商务英语', '翻译', '日语', '法语', '德语', '西班牙语', '俄语', '朝鲜语', '阿拉伯语'],
    directions: ['language', 'operations', 'sales'],
  },
  {
    label: '心理与社会研究',
    majors: ['心理学', '应用心理学', '社会学', '社会工作', '教育学'],
    directions: ['research', 'hr', 'product'],
  },
  {
    label: '法学',
    majors: ['法学', '知识产权', '国际经贸规则'],
    directions: ['legal', 'admin'],
  },
  {
    label: '设计与艺术',
    majors: ['设计学', '视觉传达设计', '数字媒体艺术', '产品设计', '工业设计', '动画', '环境设计'],
    directions: ['design', 'product', 'operations'],
  },
  {
    label: '机械与自动化',
    majors: ['机械工程', '机械设计制造及其自动化', '机械电子工程', '车辆工程', '自动化', '机器人工程', '智能制造工程'],
    directions: ['mechanical', 'embedded', 'testing'],
  },
  {
    label: '电子与通信',
    majors: ['电子信息工程', '通信工程', '电子科学与技术', '微电子科学与工程', '电气工程及其自动化', '物联网工程', '集成电路设计与集成系统'],
    directions: ['embedded', 'testing', 'mechanical'],
  },
  {
    label: '物流与工业工程',
    majors: ['物流管理', '物流工程', '供应链管理', '采购管理', '工业工程', '交通运输'],
    directions: ['supply', 'data', 'operations'],
  },
];

export const majors = ['未选择 / 跨专业探索', ...majorGroups.flatMap(group => group.majors), '其他专业'];

export function suggestedDirections(major: string) {
  return majorGroups.find(group => group.majors.includes(major))?.directions ?? [];
}

export function classifyDirection(title:string){return directions.find(d=>d.keywords.some(k=>title.includes(k)))?.id||'';}
export function directionLabel(id:string){return id==='all'?'全部方向':directions.find(d=>d.id===id)?.label||'数据分析实习';}
