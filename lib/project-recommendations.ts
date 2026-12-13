import {skillRules} from './career';
export const projectSkills:Record<string,string[]>={
 education: ['课程设计', '文字校对'],
 health: ['医学资料整理', '文字校对'],
 construction: ['工程识图与算量', '商务报价'],
 materials: ['材料数据分析', 'Excel'],
 agriculture: ['农产品调研', '供应链管理'],
 energy: ['能源数据分析', '可视化'],
 video: ['视频剪辑', '内容策划'],
 sports: ['赛事执行', '客户跟进'],
 tourism: ['接待与预订', 'Excel'],
 ecommerce: ['店铺经营分析', '客户跟进'],
 game: ['关卡策划', '用户研究'],
 environment: ['环境信息整理', '可视化'],
 gis: ['空间制图', '可视化'],
 culture: ['展览导览', '文字校对'],
 sales: ['客户跟进', '商务报价'],
 admin: ['行政与档案管理', '文字校对'],
 language: ['翻译与本地化', '文字校对'],
 media: ['新闻采编', '文字校对', '内容策划'],
 data:['SQL','Excel','Python','可视化'],frontend:['前端开发','视觉与交互设计'],operations:['内容策划','用户研究'],product:['产品分析','用户研究'],research:['用户研究','可视化'],testing:['测试评估','Python'],finance:['财务核对','Excel'],hr:['招聘与人才管理','用户研究'],legal:['法律检索','沟通协作'],mechanical:['机械与控制','Python'],embedded:['嵌入式开发','测试评估'],design:['视觉与交互设计','用户研究'],supply:['供应链管理','Excel'],backend:['后端开发','SQL'],algorithm:['算法基础','Python']
};
export function recommendedProjects(direction:string){return (projectSkills[direction]||[]).map(name=>skillRules.find(s=>s.name===name)!).filter(Boolean);}
