/* Seed data fallback (used if opened via file:// without HTTP server) + Shared constants */
window.JOURNAL_META = {
  moods: [
    { id: 'happy', label: '开心', symbol: '☀', color: '#C7933E' },
    { id: 'calm', label: '平静', symbol: '◌', color: '#4F6F58' },
    { id: 'inspired', label: '灵感', symbol: '✦', color: '#B5543A' },
    { id: 'thoughtful', label: '思考', symbol: '◈', color: '#5D6E8A' },
    { id: 'focused', label: '专注', symbol: '▲', color: '#7D654E' },
    { id: 'tired', label: '疲惫', symbol: '☾', color: '#8C7A82' }
  ],
  prompts: [
    '今天最值得记住的一个细微瞬间是什么？',
    '今天有什么事让你感到一丝平静或满足？',
    '如果给今天的自己打分，最想夸奖自己的一点是？',
    '今天读到、听到或想到的一句好话是什么？',
    '有哪些消耗精力的事，明天可以换种方式面对？',
    '此刻最想感谢的人、事或物是什么？'
  ],
  reviewTypes: {
    weekly: {
      label: '周总结',
      badge: '周度',
      template: `### 本周亮点\n- \n- \n\n### 遇到的挑战与应对\n\n\n### 自我觉察\n\n\n### 下周最重要的 1-3 件事\n- [ ] \n- [ ] `
    },
    monthly: {
      label: '月复盘',
      badge: '月度',
      template: `### 一、本月最满意的三件事\n1. \n2. \n3. \n\n### 二、未完成或遗憾的地方\n\n\n### 三、关键收获与认知更新\n\n\n### 四、下月核心目标\n- [ ] \n- [ ] \n- [ ] `
    },
    yearly: {
      label: '年度回顾',
      badge: '年度',
      template: `### 年度关键词\n\n\n### 这一年，我发生了哪些变化？\n\n\n### 值得铭记的里程碑\n- \n- \n\n### 最想感谢的人与瞬间\n\n\n### 写给明年的自己\n`
    }
  }
};

window.SEED_DATA = {
  site: {
    siteTitle: '拾光手账',
    siteSubtitle: '记录每一天的微光、思考与成长轨迹',
    github: { owner: '', repo: '', branch: 'main' },
    profile: {
      name: '林屿',
      monogram: '屿',
      avatarUrl: '',
      role: '独立思考者 · 终身学习者 · 创造与记录',
      location: '中国 · 某座安静的城市',
      status: '正在认真生活，持续写作与构建',
      bio: '你好，欢迎来到我的个人数字手账。\n\n这里是我用来对抗遗忘、整理思绪、沉淀自我的一方小天地。我会在这里记录每天值得留存的片段，定期做周复盘、月总结与年度回顾，也记录我此刻正在读的书、正在做的事，以及慢慢变成更好自己的过程。',
      motto: '凡是过往，皆为序章；每天写下一点，时间会给出答案。',
      tags: ['日常写作', '复盘思考', '独立开发', '阅读与慢生活', '长期主义'],
      links: [
        { label: 'GitHub', url: 'https://github.com' },
        { label: 'Email', url: 'mailto:hello@example.com' }
      ],
      skills: [
        { name: '写作与表达', desc: '把模糊的感受整理成清晰的文字' },
        { name: '系统思考', desc: '每周复盘，拆解目标与行动' },
        { name: '技术与创造', desc: '用趁手的工具解决生活中的真问题' }
      ],
      milestones: [
        { year: '2026', title: '搭建专属个人日志与成长档案', desc: '托管在 GitHub Pages，开始坚持每日记录与周期性自我复盘。' },
        { year: '2025', title: '建立阅读与输出习惯', desc: '全年精读 24 本书，开始用卡片笔记梳理自己的知识体系。' },
        { year: '2024', title: '重新定义生活节奏', desc: '减少信息噪音，把注意力放回健康、创造与真实的人际连接。' }
      ]
    },
    now: {
      updatedAt: '2026-12-01',
      focus: '保持每天至少 15 分钟的安静书写，在年底前完成这一年的深度复盘。',
      goals: [
        { id: 'g1', title: '连续 30 天记录每日心得', progress: 65, status: '进行中' },
        { id: 'g2', title: '完成 2026 年度个人总结长文', progress: 40, status: '进行中' },
        { id: 'g3', title: '每周三次 5 公里慢跑', progress: 80, status: '稳定保持' },
        { id: 'g4', title: '精读完《纳瓦尔宝典》并整理笔记', progress: 100, status: '已完成' }
      ],
      favorites: [
        { type: '在读', title: '《思考，快与慢》', note: '重新审视日常决策里的直觉偏差' },
        { type: '单曲', title: 'Ryuichi Sakamoto - Merry Christmas Mr. Lawrence', note: '夜晚写作时最让人平静的前奏' },
        { type: '习惯', title: '晨间一杯手冲 + 10 分钟纸笔规划', note: '比刷手机开启一天舒服太多' }
      ]
    }
  },
  entries: [
    {
      id: 'entry-2026-12-01',
      date: '2026-12-01',
      title: '十二月的第一天：给自己的思绪安一个家',
      mood: 'inspired',
      energy: 5,
      weather: '晴 · 微凉',
      tags: ['生活', '新开始', '写作'],
      pinned: true,
      content: '终于把自己的个人记录网站搭起来了。\n\n一直想要这样一个地方：没有算法推荐，没有点赞焦虑，页面干净得像一张温润的米白纸。别人可以安静地路过、看看我愿意分享的部分，但只有我登录后，才能在这里落笔修改。\n\n### 今天的小确幸\n- 早起喝到一杯温度刚刚好的热美式\n- 把年底前最重要的三件事理清了优先级\n- 开始用热力图记录每一天的行动痕迹\n\n> 写下来，本身就是把散落的时间重新拾起来的过程。\n\n明天继续，哪怕只写三句话也算数。',
      createdAt: '2026-12-01T08:00:00+08:00',
      updatedAt: '2026-12-01T08:00:00+08:00'
    },
    {
      id: 'entry-2026-11-29',
      date: '2026-11-29',
      title: '周末慢跑与一次彻底的桌面断舍离',
      mood: 'calm',
      energy: 4,
      weather: '多云',
      tags: ['运动', '整理', '周末'],
      pinned: false,
      content: '上午去公园跑了 5 公里，深秋转冬的空气清冽得让人头脑一下子清醒起来。\n\n下午花了两个小时整理书桌和电脑文件夹：\n1. 清空了积攒三个月的 `Downloads` 文件夹\n2. 给常用的资料按年份和主题重新归档\n3. 把桌面上多余的线缆全部隐藏起来\n\n环境变得清爽以后，心里的杂音也跟着小了很多。**秩序感真的能带来持续的能量。**',
      createdAt: '2026-11-29T21:15:00+08:00',
      updatedAt: '2026-11-29T21:15:00+08:00'
    },
    {
      id: 'entry-2026-11-26',
      date: '2026-11-26',
      title: '关于「慢下来」的一点思考',
      mood: 'thoughtful',
      energy: 3,
      weather: '小雨',
      tags: ['思考', '阅读', '节奏'],
      pinned: false,
      content: '前两天节奏太赶，总想一天之内把所有待办都划掉，结果反而每件事都做得浮躁。\n\n今晚泡茶的时候突然意识到：\n- [x] 区分「紧急的琐事」和「重要但需要耐心的大事」\n- [x] 允许自己每天留出一段完全不被打扰的空白时间\n- [ ] 睡前一小时把手机放到书房充电\n\n真正拉开差距的，往往不是某一天拼命冲刺，而是连续一百天都保持稳定的步频。',
      createdAt: '2026-11-26T22:40:00+08:00',
      updatedAt: '2026-11-26T22:40:00+08:00'
    }
  ],
  reviews: [
    {
      id: 'review-2026-11',
      type: 'monthly',
      period: '2026年11月',
      date: '2026-11-30',
      title: '十一月复盘：建立节奏，比追求完美更重要',
      keywords: ['稳住节奏', '断舍离', '早睡早起'],
      scores: { growth: 4, health: 4, mindset: 5, output: 4 },
      content: '### 一、本月最满意的三件事\n1. **运动没有间断**：哪怕天冷了，依然保持了每周三次慢跑，精力曲线比上个月平稳很多。\n2. **开始认真写每日记录**：不再把想法只留在脑子里打转，文字让情绪有了出口。\n3. **学会对低价值事务说不**：省下来的时间用来阅读和陪伴重要的人。\n\n### 二、遇到的卡点与反思\n月中旬有一周因为同时开了太多小任务，出现了明显的精力分散。以后同一时间只锁定 **2 个核心目标**，其余都放进「以后再做」清单。\n\n### 三、十二月行动约定\n- 坚持在「拾光手账」里记录每日片段，至少点亮 25 个格子\n- 抽两个完整的周末，梳理全年照片与笔记，写好 2026 年度总结\n- 保持十一点半前熄灯休息',
      createdAt: '2026-11-30T21:00:00+08:00',
      updatedAt: '2026-11-30T21:00:00+08:00'
    }
  ],
  vault: []
};
