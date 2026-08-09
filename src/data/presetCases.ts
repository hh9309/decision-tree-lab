import { RiskCase } from '../types/decisionTree';
import { evaluateDecisionTree } from '../utils/treeEngine';

export const presetCases: RiskCase[] = [
  {
    id: 'case-capacity-expansion',
    title: '企业产能扩建决策 (建大厂 vs 建小厂)',
    category: '生产与制造管理',
    description: '面对未来市场需求的重大不确定性（高需求 vs 低需求），企业需要在“新建大型工厂”、“新建小型工厂”或“维持现状”之间做风险决策。',
    background: '某制造企业计划投产一款新型智能硬件。根据市场预测，未来3年市场高需求的概率为 70% (P=0.7)，低需求的概率为 30% (P=0.3)。建大厂需要投资 100 万元，高需求下可获收益 300 万元，低需求下亏损 60 万元（净收益 -60 万）；建小厂投资 40 万元，高需求收益 140 万元，低需求收益 30 万元。',
    evpiNotes: '不确定性下的完全情报期望价值 (EVPI)：若能在决策前通过完美预测得知准确需求，该情报的最大支付上限是多少？',
    keyInsights: [
      '期望货币价值 (EMV) 计算显示建大厂为基本最优方案。',
      '关键临界点分析：当高需求概率 P(高需求) > 42.8% 时，建大厂优于建小厂。',
      '风险提示：建大厂在低需求下存在 60 万元的直接亏损风险，若企业现金流吃紧，需考虑风险规避效用。'
    ],
    tree: evaluateDecisionTree({
      rootId: 'n-root',
      nodes: {
        'n-root': {
          id: 'n-root',
          name: '产能扩建决策',
          type: 'decision',
          parentId: null,
          childrenIds: ['n-big', 'n-small', 'n-no'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'n-big': {
          id: 'n-big',
          name: '建大工厂',
          type: 'chance',
          parentId: 'n-root',
          childrenIds: ['n-big-high', 'n-big-low'],
          prob: 1,
          payoff: 0,
          cost: 100 // 投资成本 100万
        },
        'n-big-high': {
          id: 'n-big-high',
          name: '高市场需求',
          type: 'terminal',
          parentId: 'n-big',
          childrenIds: [],
          prob: 0.7,
          payoff: 300, // 300万
          cost: 0
        },
        'n-big-low': {
          id: 'n-big-low',
          name: '低市场需求',
          type: 'terminal',
          parentId: 'n-big',
          childrenIds: [],
          prob: 0.3,
          payoff: -60, // 亏损60万
          cost: 0
        },
        'n-small': {
          id: 'n-small',
          name: '建小工厂',
          type: 'chance',
          parentId: 'n-root',
          childrenIds: ['n-small-high', 'n-small-low'],
          prob: 1,
          payoff: 0,
          cost: 40 // 投资成本 40万
        },
        'n-small-high': {
          id: 'n-small-high',
          name: '高市场需求',
          type: 'terminal',
          parentId: 'n-small',
          childrenIds: [],
          prob: 0.7,
          payoff: 140,
          cost: 0
        },
        'n-small-low': {
          id: 'n-small-low',
          name: '低市场需求',
          type: 'terminal',
          parentId: 'n-small',
          childrenIds: [],
          prob: 0.3,
          payoff: 30,
          cost: 0
        },
        'n-no': {
          id: 'n-no',
          name: '维持现状不扩建',
          type: 'terminal',
          parentId: 'n-root',
          childrenIds: [],
          prob: 1,
          payoff: 0,
          cost: 0
        }
      }
    })
  },
  {
    id: 'case-rd-market-test',
    title: '新药研发与市场调查测试 (测试成本与 EVSI 推算)',
    category: '创新与研发风险',
    description: '企业面临是否先花费 15 万元进行市场前期测试（获得抽样情报），然后再决定是否进行正式批量生产与上市。',
    background: '某医药公司研发出一种新保健药物。直接上市收益：成功概率 50%（收益 200 万元），失败概率 50%（亏损 100 万元）。若先花费 15 万元做市场试点测试：如果测试报告“看好”（概率 60%），正式上市成功概率升至 80%；若测试报告“不看好”（概率 40%），正式上市成功概率仅为 10%。决策者需判断是否应该付费测试。',
    evpiNotes: '抽样情报价值 (EVSI) = 有测试条件下的期望收益 - 无测试条件下的期望收益。若 EVSI > 测试成本 (15万)，则付费测试是划算的！',
    keyInsights: [
      '无测试直接上市 EMV = 0.5 * 200 + 0.5 * (-100) = 50 万元。',
      '先做 15 万元市场测试后，若报告看好则上市（期望收益高），若不看好则放弃上市（避免 100 万亏损）。',
      '扣除 15 万测试费后，选择先测试路线的净 EMV = 63 万元，优于直接上市！说明市场试销测试带来巨大的不确定性消除价值！'
    ],
    tree: evaluateDecisionTree({
      rootId: 'r-root',
      nodes: {
        'r-root': {
          id: 'r-root',
          name: '新药上市决策',
          type: 'decision',
          parentId: null,
          childrenIds: ['r-direct', 'r-test', 'r-cancel'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'r-direct': {
          id: 'r-direct',
          name: '直接批量上市',
          type: 'chance',
          parentId: 'r-root',
          childrenIds: ['r-d-succ', 'r-d-fail'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'r-d-succ': {
          id: 'r-d-succ',
          name: '上市成功',
          type: 'terminal',
          parentId: 'r-direct',
          childrenIds: [],
          prob: 0.5,
          payoff: 200,
          cost: 0
        },
        'r-d-fail': {
          id: 'r-d-fail',
          name: '上市失败',
          type: 'terminal',
          parentId: 'r-direct',
          childrenIds: [],
          prob: 0.5,
          payoff: -100,
          cost: 0
        },
        'r-test': {
          id: 'r-test',
          name: '先做市场试点测试',
          type: 'chance',
          parentId: 'r-root',
          childrenIds: ['r-t-favorable', 'r-t-unfavorable'],
          prob: 1,
          payoff: 0,
          cost: 15 // 测试成本 15 万
        },
        'r-t-favorable': {
          id: 'r-t-favorable',
          name: '测试结果看好 (概率60%)',
          type: 'decision',
          parentId: 'r-test',
          childrenIds: ['r-tf-launch', 'r-tf-giveup'],
          prob: 0.6,
          payoff: 0,
          cost: 0
        },
        'r-tf-launch': {
          id: 'r-tf-launch',
          name: '选择上市',
          type: 'chance',
          parentId: 'r-t-favorable',
          childrenIds: ['r-tfl-s', 'r-tfl-f'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'r-tfl-s': {
          id: 'r-tfl-s',
          name: '成功',
          type: 'terminal',
          parentId: 'r-tf-launch',
          childrenIds: [],
          prob: 0.8,
          payoff: 200,
          cost: 0
        },
        'r-tfl-f': {
          id: 'r-tfl-f',
          name: '失败',
          type: 'terminal',
          parentId: 'r-tf-launch',
          childrenIds: [],
          prob: 0.2,
          payoff: -100,
          cost: 0
        },
        'r-tf-giveup': {
          id: 'r-tf-giveup',
          name: '放弃项目',
          type: 'terminal',
          parentId: 'r-t-favorable',
          childrenIds: [],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'r-t-unfavorable': {
          id: 'r-t-unfavorable',
          name: '测试结果不看好 (概率40%)',
          type: 'decision',
          parentId: 'r-test',
          childrenIds: ['r-tu-launch', 'r-tu-giveup'],
          prob: 0.4,
          payoff: 0,
          cost: 0
        },
        'r-tu-launch': {
          id: 'r-tu-launch',
          name: '强行上市',
          type: 'chance',
          parentId: 'r-t-unfavorable',
          childrenIds: ['r-tul-s', 'r-tul-f'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'r-tul-s': {
          id: 'r-tul-s',
          name: '成功',
          type: 'terminal',
          parentId: 'r-tu-launch',
          childrenIds: [],
          prob: 0.1,
          payoff: 200,
          cost: 0
        },
        'r-tul-f': {
          id: 'r-tul-f',
          name: '失败',
          type: 'terminal',
          parentId: 'r-tu-launch',
          childrenIds: [],
          prob: 0.9,
          payoff: -100,
          cost: 0
        },
        'r-tu-giveup': {
          id: 'r-tu-giveup',
          name: '选择放弃 (止损)',
          type: 'terminal',
          parentId: 'r-t-unfavorable',
          childrenIds: [],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'r-cancel': {
          id: 'r-cancel',
          name: '直接放弃研发',
          type: 'terminal',
          parentId: 'r-root',
          childrenIds: [],
          prob: 1,
          payoff: 0,
          cost: 0
        }
      }
    })
  },
  {
    id: 'case-bidding-strategy',
    title: '工程项目投标与竞价策略 (中标概率 vs 利润空间)',
    category: '商业竞标与战略定价',
    description: '建筑施工企业参与某大型基础设施竞标，面临报价过高导致中标率过低，或报价过低导致利润薄弱的双重博弈。',
    background: '项目编制成本为 300 万元，编制标书固定费用 5 万元。高报价 450 万元（利润 150 万，中标率 20%）；中报价 400 万元（利润 100 万，中标率 50%）；低报价 350 万元（利润 50 万，中标率 80%）。不中标则损失 5 万元标书费。',
    evpiNotes: '标价选择是中标概率与利润额之间的博弈。中标概率提升能否弥补利润单价下降？',
    keyInsights: [
      '中报价 EMV = 0.5 * 100 + 0.5 * 0 - 5 = 45 万元。',
      '低报价 EMV = 0.8 * 50 + 0.2 * 0 - 5 = 35 万元。',
      '高报价 EMV = 0.2 * 150 + 0.8 * 0 - 5 = 25 万元。',
      '期望货币价值最大化选择为【中报价 400 万元】。'
    ],
    tree: evaluateDecisionTree({
      rootId: 'b-root',
      nodes: {
        'b-root': {
          id: 'b-root',
          name: '项目竞标报价',
          type: 'decision',
          parentId: null,
          childrenIds: ['b-high', 'b-mid', 'b-low', 'b-no'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'b-high': {
          id: 'b-high',
          name: '高报价 (450万)',
          type: 'chance',
          parentId: 'b-root',
          childrenIds: ['b-h-win', 'b-h-lose'],
          prob: 1,
          payoff: 0,
          cost: 5 // 标书编制费 5万
        },
        'b-h-win': {
          id: 'b-h-win',
          name: '中标 (P=0.2)',
          type: 'terminal',
          parentId: 'b-high',
          childrenIds: [],
          prob: 0.2,
          payoff: 150,
          cost: 0
        },
        'b-h-lose': {
          id: 'b-h-lose',
          name: '未中标 (P=0.8)',
          type: 'terminal',
          parentId: 'b-high',
          childrenIds: [],
          prob: 0.8,
          payoff: 0,
          cost: 0
        },
        'b-mid': {
          id: 'b-mid',
          name: '中报价 (400万)',
          type: 'chance',
          parentId: 'b-root',
          childrenIds: ['b-m-win', 'b-m-lose'],
          prob: 1,
          payoff: 0,
          cost: 5
        },
        'b-m-win': {
          id: 'b-m-win',
          name: '中标 (P=0.5)',
          type: 'terminal',
          parentId: 'b-mid',
          childrenIds: [],
          prob: 0.5,
          payoff: 100,
          cost: 0
        },
        'b-m-lose': {
          id: 'b-m-lose',
          name: '未中标 (P=0.5)',
          type: 'terminal',
          parentId: 'b-mid',
          childrenIds: [],
          prob: 0.5,
          payoff: 0,
          cost: 0
        },
        'b-low': {
          id: 'b-low',
          name: '低报价 (350万)',
          type: 'chance',
          parentId: 'b-root',
          childrenIds: ['b-l-win', 'b-l-lose'],
          prob: 1,
          payoff: 0,
          cost: 5
        },
        'b-l-win': {
          id: 'b-l-win',
          name: '中标 (P=0.8)',
          type: 'terminal',
          parentId: 'b-low',
          childrenIds: [],
          prob: 0.8,
          payoff: 50,
          cost: 0
        },
        'b-l-lose': {
          id: 'b-l-lose',
          name: '未中标 (P=0.2)',
          type: 'terminal',
          parentId: 'b-low',
          childrenIds: [],
          prob: 0.2,
          payoff: 0,
          cost: 0
        },
        'b-no': {
          id: 'b-no',
          name: '放弃竞标',
          type: 'terminal',
          parentId: 'b-root',
          childrenIds: [],
          prob: 1,
          payoff: 0,
          cost: 0
        }
      }
    })
  },
  {
    id: 'case-disaster-insurance',
    title: '企业防灾保险投保决策 (风险规避与效用函数)',
    category: '企业风险控制与保险学',
    description: '展示在小概率、大损失的黑天鹅灾害面前，为什么“期望收益为负”的保险方案会被风险规避型管理者主动选择。',
    background: '某化工厂厂房资产价值 500 万元。根据历史气象与灾害统计，发生重大火灾事故的概率为 1% (P=0.01)，损失为 400 万元。保险公司提供全额火灾保险，保费为每年 6 万元（包含保险公司的运营成本与利润附加）。',
    evpiNotes: '按单纯 EMV 计算，不买保险期望损失为 4 万元，买保险固定支出 6 万元（EMV = -6万），理性 EMV 应该不买。但为何 99% 企业都会选择买保险？这正是“风险规避效用函数 (Utility Function)”的作用！',
    keyInsights: [
      '单纯货币期望值 (EMV)：不投保 EMV = -4万 > 投保 EMV = -6万。',
      '风险规避效用分析：若发生 400 万巨额损失会导致化工厂破产倒闭，负效用极高！',
      '当引入风险规避凹效用函数 U(x) 时，购买保险的负效用远远低于面临破产风险的期望负效用。'
    ],
    tree: evaluateDecisionTree({
      rootId: 'i-root',
      nodes: {
        'i-root': {
          id: 'i-root',
          name: '防灾保险决策',
          type: 'decision',
          parentId: null,
          childrenIds: ['i-insure', 'i-no-insure'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'i-insure': {
          id: 'i-insure',
          name: '购买商业火灾险',
          type: 'terminal',
          parentId: 'i-root',
          childrenIds: [],
          prob: 1,
          payoff: -6, // 确定支出保费 6万
          cost: 0
        },
        'i-no-insure': {
          id: 'i-no-insure',
          name: '不购买保险 (裸奔)',
          type: 'chance',
          parentId: 'i-root',
          childrenIds: ['i-fire', 'i-safe'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'i-fire': {
          id: 'i-fire',
          name: '发生重大火灾事故 (P=0.01)',
          type: 'terminal',
          parentId: 'i-no-insure',
          childrenIds: [],
          prob: 0.01,
          payoff: -400, // 损失400万
          cost: 0
        },
        'i-safe': {
          id: 'i-safe',
          name: '平安无事 (P=0.99)',
          type: 'terminal',
          parentId: 'i-no-insure',
          childrenIds: [],
          prob: 0.99,
          payoff: 0,
          cost: 0
        }
      }
    })
  },
  {
    id: 'case-iot-chip-strategy',
    title: '智能IoT芯片战略选择 (自研芯片 vs IP授权 vs 联合研发)',
    category: '高科技与芯片研发战略',
    description: '面临智能终端芯片需求的不确定性，企业在巨额自研高收益、外购IP低风险与联合研发风险共担之间做核心战略权衡。',
    background: '某智能硬件巨头计划为其下一代智能 Wearable/AIoT 终端配备专属 AI 芯片。面临三大战略路径：【自研高端 AIoT SoC】研发成本 1,200 万元，若终端爆款大卖（P=0.4）收益 3,500 万元，表现平平（P=0.4）收益 800 万元，技术延期惨败（P=0.2）直接亏损 -1,000 万元；【授权成熟 IP 与代工】研发与授权成本 300 万元，大卖收益 1,200 万元，平平收益 500 万元，惨败亏损 -100 万元；【与上游厂商联合开发】研发成本 600 万元，大卖收益 2,200 万元，平平收益 700 万元，惨败亏损 -300 万元。',
    evpiNotes: '芯片研发具有高沉没成本与长周期特征。完全情报价值 (EVPI) 可衡量如果在研发立项前取得极精准市场及技术成功率预测，企业最多愿意支付的情报评估费用。',
    keyInsights: [
      '期望货币价值 (EMV) 分析：联合开发路径 EMV = 500 万元 为中性期望最高方案，优于自研 (320万) 和 IP授权 (360万)。',
      '下行风险暴露：自研芯片在惨败（P=0.2）下存在 -1000 万元的巨额亏损风险，若企业现金流不足以抵御尾部风险，需考虑风险规避效用。',
      '战略权衡：联合开发路径实现了研发成本与市场风险的极佳共担平衡。'
    ],
    tree: evaluateDecisionTree({
      rootId: 'chip-root',
      nodes: {
        'chip-root': {
          id: 'chip-root',
          name: 'AIoT芯片战略选择',
          type: 'decision',
          parentId: null,
          childrenIds: ['chip-self', 'chip-ip', 'chip-joint'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'chip-self': {
          id: 'chip-self',
          name: '路径A: 自研高端SoC',
          type: 'chance',
          parentId: 'chip-root',
          childrenIds: ['chip-s-hit', 'chip-s-mid', 'chip-s-fail'],
          prob: 1,
          payoff: 0,
          cost: 1200
        },
        'chip-s-hit': {
          id: 'chip-s-hit',
          name: '爆款大卖 (P=0.4)',
          type: 'terminal',
          parentId: 'chip-self',
          childrenIds: [],
          prob: 0.4,
          payoff: 3500,
          cost: 0
        },
        'chip-s-mid': {
          id: 'chip-s-mid',
          name: '表现平平 (P=0.4)',
          type: 'terminal',
          parentId: 'chip-self',
          childrenIds: [],
          prob: 0.4,
          payoff: 800,
          cost: 0
        },
        'chip-s-fail': {
          id: 'chip-s-fail',
          name: '技术延期惨败 (P=0.2)',
          type: 'terminal',
          parentId: 'chip-self',
          childrenIds: [],
          prob: 0.2,
          payoff: -1000,
          cost: 0
        },
        'chip-ip': {
          id: 'chip-ip',
          name: '路径B: 授权成熟IP',
          type: 'chance',
          parentId: 'chip-root',
          childrenIds: ['chip-i-hit', 'chip-i-mid', 'chip-i-fail'],
          prob: 1,
          payoff: 0,
          cost: 300
        },
        'chip-i-hit': {
          id: 'chip-i-hit',
          name: '爆款大卖 (P=0.4)',
          type: 'terminal',
          parentId: 'chip-ip',
          childrenIds: [],
          prob: 0.4,
          payoff: 1200,
          cost: 0
        },
        'chip-i-mid': {
          id: 'chip-i-mid',
          name: '表现平平 (P=0.4)',
          type: 'terminal',
          parentId: 'chip-ip',
          childrenIds: [],
          prob: 0.4,
          payoff: 500,
          cost: 0
        },
        'chip-i-fail': {
          id: 'chip-i-fail',
          name: '技术延期惨败 (P=0.2)',
          type: 'terminal',
          parentId: 'chip-ip',
          childrenIds: [],
          prob: 0.2,
          payoff: -100,
          cost: 0
        },
        'chip-joint': {
          id: 'chip-joint',
          name: '路径C: 联合研发',
          type: 'chance',
          parentId: 'chip-root',
          childrenIds: ['chip-j-hit', 'chip-j-mid', 'chip-j-fail'],
          prob: 1,
          payoff: 0,
          cost: 600
        },
        'chip-j-hit': {
          id: 'chip-j-hit',
          name: '爆款大卖 (P=0.4)',
          type: 'terminal',
          parentId: 'chip-joint',
          childrenIds: [],
          prob: 0.4,
          payoff: 2200,
          cost: 0
        },
        'chip-j-mid': {
          id: 'chip-j-mid',
          name: '表现平平 (P=0.4)',
          type: 'terminal',
          parentId: 'chip-joint',
          childrenIds: [],
          prob: 0.4,
          payoff: 700,
          cost: 0
        },
        'chip-j-fail': {
          id: 'chip-j-fail',
          name: '技术延期惨败 (P=0.2)',
          type: 'terminal',
          parentId: 'chip-joint',
          childrenIds: [],
          prob: 0.2,
          payoff: -300,
          cost: 0
        }
      }
    })
  },
  {
    id: 'case-stock-position-building',
    title: 'A股/港股核心资产股票建仓决策 (一次性重仓 vs 金字塔分批 vs 观望固收)',
    category: '金融投资与资产配置',
    description: '面对宏观变局与市场波动，投资者在单边重仓追涨、金字塔分批建仓与观望国债固收之间平衡风险与收益。',
    background: '某投资者拟对 500 万元资金进行科技龙头股票建仓决策。可选策略：【一次性重仓】若强牛突破（P=0.35）收益 300 万元，震荡盘整（P=0.45）收益 50 万元，黑天鹅大跌（P=0.20）亏损 -150 万元；【金字塔分批建仓】若强牛突破（P=0.35）收益 190 万元，震荡盘整（P=0.45）收益 60 万元，黑天鹅大跌（P=0.20）分批拉低成本亏损仅 -40 万元；【观望并买入国债】确定性收益 12.5 万元。',
    evpiNotes: '金融交易中的分批建仓策略本质上是用部分上涨利润换取极端黑天鹅行情下的风险保护，提升整体投资组合的卡玛比率与风险调整后收益。',
    keyInsights: [
      'EMV 计算：一次性重仓 EMV = 97.5 万元；金字塔分批建仓 EMV = 85.5 万元；观望国债 EMV = 12.5 万元。',
      '极端下行保护：一次性重仓在行情破位时存在 -150 万元亏损（-30%），而分批建仓将最大亏损压制至 -40 万元（-8%）。',
      '风险规避效用 (Risk-Averse Utility)：引入凹效用函数后，分批建仓的效用得分在多数风险规避系数下超越一次性重仓！'
    ],
    tree: evaluateDecisionTree({
      rootId: 'stock-root',
      nodes: {
        'stock-root': {
          id: 'stock-root',
          name: '股票建仓策略',
          type: 'decision',
          parentId: null,
          childrenIds: ['stock-full', 'stock-batch', 'stock-bond'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'stock-full': {
          id: 'stock-full',
          name: '策略A: 一次性全额重仓',
          type: 'chance',
          parentId: 'stock-root',
          childrenIds: ['stock-f-bull', 'stock-f-side', 'stock-f-bear'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'stock-f-bull': {
          id: 'stock-f-bull',
          name: '强牛突破 (P=0.35)',
          type: 'terminal',
          parentId: 'stock-full',
          childrenIds: [],
          prob: 0.35,
          payoff: 300,
          cost: 0
        },
        'stock-f-side': {
          id: 'stock-f-side',
          name: '震荡盘整 (P=0.45)',
          type: 'terminal',
          parentId: 'stock-full',
          childrenIds: [],
          prob: 0.45,
          payoff: 50,
          cost: 0
        },
        'stock-f-bear': {
          id: 'stock-f-bear',
          name: '黑天鹅大跌 (P=0.20)',
          type: 'terminal',
          parentId: 'stock-full',
          childrenIds: [],
          prob: 0.2,
          payoff: -150,
          cost: 0
        },
        'stock-batch': {
          id: 'stock-batch',
          name: '策略B: 金字塔分批建仓',
          type: 'chance',
          parentId: 'stock-root',
          childrenIds: ['stock-b-bull', 'stock-b-side', 'stock-b-bear'],
          prob: 1,
          payoff: 0,
          cost: 0
        },
        'stock-b-bull': {
          id: 'stock-b-bull',
          name: '强牛突破 (P=0.35)',
          type: 'terminal',
          parentId: 'stock-batch',
          childrenIds: [],
          prob: 0.35,
          payoff: 190,
          cost: 0
        },
        'stock-b-side': {
          id: 'stock-b-side',
          name: '震荡盘整 (P=0.45)',
          type: 'terminal',
          parentId: 'stock-batch',
          childrenIds: [],
          prob: 0.45,
          payoff: 60,
          cost: 0
        },
        'stock-b-bear': {
          id: 'stock-b-bear',
          name: '黑天鹅大跌 (P=0.20)',
          type: 'terminal',
          parentId: 'stock-batch',
          childrenIds: [],
          prob: 0.2,
          payoff: -40,
          cost: 0
        },
        'stock-bond': {
          id: 'stock-bond',
          name: '策略C: 观望买入国债',
          type: 'terminal',
          parentId: 'stock-root',
          childrenIds: [],
          prob: 1,
          payoff: 12.5,
          cost: 0
        }
      }
    })
  }
];
