import React, { useState, useMemo } from 'react';

interface Question {
  id: number;
  subject: string;
  type: 'choice' | 'truefalse' | 'short';
  difficulty: 1 | 2 | 3;
  text: string;
  options?: { A: string; B: string; C: string; D: string };
  answer: string;
  explanation: string;
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    subject: '数据结构',
    type: 'choice',
    difficulty: 1,
    text: '单链表中，在已知某节点指针p的情况下，删除其后继节点的时间复杂度为？',
    options: { A: 'O(1)', B: 'O(n)', C: 'O(log n)', D: 'O(n²)' },
    answer: 'A',
    explanation: '已知节点p，删除后继只需 p->next = p->next->next，一步完成，时间复杂度O(1)。',
  },
  {
    id: 2,
    subject: '数据结构',
    type: 'choice',
    difficulty: 2,
    text: '对n个元素进行堆排序，其最坏情况下的时间复杂度为？',
    options: { A: 'O(n)', B: 'O(n log n)', C: 'O(n²)', D: 'O(log n)' },
    answer: 'B',
    explanation: '建堆O(n)，每次取极值后调整O(log n)，共n次，总复杂度O(n log n)，最好最坏均如此。',
  },
  {
    id: 3,
    subject: '数据结构',
    type: 'truefalse',
    difficulty: 1,
    text: '完全二叉树中，若一个节点没有左子节点，则它一定是叶节点。',
    answer: '正确',
    explanation: '完全二叉树按层从左到右排列，若无左子节点则不可能有右子节点，故必为叶节点。',
  },
  {
    id: 4,
    subject: '数据结构',
    type: 'choice',
    difficulty: 2,
    text: '快速排序在最坏情况下的时间复杂度是？',
    options: { A: 'O(n log n)', B: 'O(n)', C: 'O(n²)', D: 'O(n³)' },
    answer: 'C',
    explanation: '最坏情况（已排序数组选首/尾元素为基准）每次划分为1和n-1，递归n层，总复杂度O(n²)。',
  },
  {
    id: 5,
    subject: '数据结构',
    type: 'short',
    difficulty: 3,
    text: '简述AVL树与普通二叉搜索树的区别，以及AVL树的旋转操作。',
    answer: 'AVL树是自平衡BST，任意节点左右子树高度差不超过1，通过旋转维持平衡。',
    explanation: 'AVL树有四种旋转：LL右旋、RR左旋、LR先左后右旋、RL先右后左旋，保证查找/插入/删除均为O(log n)。普通BST最坏退化为链表O(n)。',
  },
  {
    id: 6,
    subject: '数据结构',
    type: 'choice',
    difficulty: 1,
    text: '栈和队列的共同特点是？',
    options: { A: '都是先进先出', B: '都是先进后出', C: '只允许在端点处插入和删除', D: '没有共同点' },
    answer: 'C',
    explanation: '栈（LIFO）只在栈顶操作，队列（FIFO）只在两端操作，二者都是端点处进行插入删除的线性结构。',
  },
  {
    id: 7,
    subject: '数据结构',
    type: 'choice',
    difficulty: 2,
    text: '一棵有n个节点的完全二叉树，其叶节点个数为？',
    options: { A: 'n/2', B: '⌊n/2⌋', C: '⌈n/2⌉', D: 'n-1' },
    answer: 'C',
    explanation: 'n个节点完全二叉树叶节点数为⌈n/2⌉。n偶数时为n/2，n奇数时为(n+1)/2，统一写作⌈n/2⌉。',
  },
  // 操作系统
  {
    id: 8,
    subject: '操作系统',
    type: 'choice',
    difficulty: 2,
    text: '在进程调度中，能有效避免"饥饿"问题的调度算法是？',
    options: { A: '短作业优先（SJF）', B: '优先级调度', C: '时间片轮转（RR）', D: '先来先服务（FCFS）' },
    answer: 'C',
    explanation: '时间片轮转按固定时间片依次调度，每个进程定期获得CPU，不会出现饥饿。SJF和优先级调度可能导致长作业或低优先级进程永远等待。',
  },
  {
    id: 9,
    subject: '操作系统',
    type: 'choice',
    difficulty: 2,
    text: '死锁产生的必要条件不包括？',
    options: { A: '互斥条件', B: '请求与保持条件', C: '非抢占条件', D: '进程数量多于资源数量' },
    answer: 'D',
    explanation: '死锁四个必要条件：互斥、请求与保持、非抢占、循环等待。进程与资源数量关系并非必要条件。',
  },
  {
    id: 10,
    subject: '操作系统',
    type: 'truefalse',
    difficulty: 1,
    text: '虚拟内存技术允许程序使用比实际物理内存更大的地址空间。',
    answer: '正确',
    explanation: '虚拟内存通过页面置换将暂不用的页面换出到磁盘，使进程可使用远大于物理内存的逻辑地址空间。',
  },
  {
    id: 11,
    subject: '操作系统',
    type: 'choice',
    difficulty: 3,
    text: '银行家算法用于解决什么问题？',
    options: { A: '内存分配', B: '死锁预防', C: '死锁避免', D: '死锁检测与恢复' },
    answer: 'C',
    explanation: '银行家算法是死锁避免算法，分配前检查系统是否仍处于安全状态（存在安全序列），只有安全时才分配。',
  },
  {
    id: 12,
    subject: '操作系统',
    type: 'choice',
    difficulty: 2,
    text: '分页存储中，页面大小4KB，逻辑地址32位，则页表项最多有多少个？',
    options: { A: '2^10', B: '2^20', C: '2^12', D: '2^32' },
    answer: 'B',
    explanation: '4KB=2^12字节，页内偏移12位，页号占32-12=20位，最多2^20个页表项。',
  },
  {
    id: 13,
    subject: '操作系统',
    type: 'short',
    difficulty: 3,
    text: '什么是进程和线程？它们之间的主要区别是什么？',
    answer: '进程是资源分配基本单位，线程是CPU调度基本单位，线程共享进程地址空间和资源。',
    explanation: '区别：1.进程有独立地址空间，线程共享；2.进程切换开销大，线程小；3.同进程线程通信方便，进程间需IPC；4.线程依赖进程存在。',
  },
  // 计算机网络
  {
    id: 14,
    subject: '计算机网络',
    type: 'choice',
    difficulty: 1,
    text: 'TCP三次握手中，第二次握手服务器发送报文的SYN和ACK标志位分别为？',
    options: { A: 'SYN=0, ACK=0', B: 'SYN=1, ACK=0', C: 'SYN=0, ACK=1', D: 'SYN=1, ACK=1' },
    answer: 'D',
    explanation: '第二次握手服务器确认客户端SYN（ACK=1）同时发送自己的SYN请求（SYN=1），故SYN=1, ACK=1。',
  },
  {
    id: 15,
    subject: '计算机网络',
    type: 'choice',
    difficulty: 2,
    text: 'HTTP/1.1相对于HTTP/1.0最主要的改进是？',
    options: { A: '支持HTTPS', B: '持久连接（Keep-Alive）', C: '支持POST方法', D: '引入Cookie' },
    answer: 'B',
    explanation: 'HTTP/1.1默认启用持久连接，允许一个TCP连接发送多个请求/响应，避免每次请求新建连接的开销。',
  },
  {
    id: 16,
    subject: '计算机网络',
    type: 'truefalse',
    difficulty: 1,
    text: 'UDP协议提供可靠的、面向连接的数据传输服务。',
    answer: '错误',
    explanation: 'UDP是无连接、不可靠协议，不保证到达、顺序和不重复，但低延迟、开销小，适用于实时音视频、DNS等场景。TCP才是可靠面向连接协议。',
  },
  {
    id: 17,
    subject: '计算机网络',
    type: 'choice',
    difficulty: 2,
    text: 'IP地址192.168.1.0/24中，可用主机地址数量为？',
    options: { A: '254', B: '255', C: '256', D: '253' },
    answer: 'A',
    explanation: '/24子网有2^8=256个地址，减去网络地址和广播地址，可用主机地址为254个。',
  },
  {
    id: 18,
    subject: '计算机网络',
    type: 'choice',
    difficulty: 3,
    text: 'OSPF路由协议属于哪种类型？',
    options: { A: '距离向量路由协议', B: '链路状态路由协议', C: '路径向量路由协议', D: '外部网关协议' },
    answer: 'B',
    explanation: 'OSPF是链路状态路由协议，每台路由器维护完整拓扑图，用Dijkstra算法计算最短路径。RIP是距离向量，BGP是路径向量。',
  },
  {
    id: 19,
    subject: '计算机网络',
    type: 'short',
    difficulty: 2,
    text: '简述DNS域名解析的过程。',
    answer: 'DNS解析通过递归/迭代查询，从根域名服务器到权威域名服务器逐级查找，最终返回IP地址。',
    explanation: '1.客户端向本地DNS查询；2.本地DNS无缓存则向根服务器查询；3.根返回顶级域名服务器地址；4.逐级递归直到权威服务器返回IP；5.结果缓存返回客户端，通常毫秒级完成。',
  },
  // 数据库
  {
    id: 20,
    subject: '数据库',
    type: 'choice',
    difficulty: 1,
    text: '关系数据库中，下列哪个不是事务ACID特性之一？',
    options: { A: '原子性（Atomicity）', B: '一致性（Consistency）', C: '独立性（Independence）', D: '持久性（Durability）' },
    answer: 'C',
    explanation: 'ACID四特性：原子性、一致性、隔离性（Isolation）、持久性。不是"独立性"而是"隔离性"。',
  },
  {
    id: 21,
    subject: '数据库',
    type: 'choice',
    difficulty: 2,
    text: '第三范式（3NF）要求消除？',
    options: { A: '重复组', B: '部分函数依赖', C: '传递函数依赖', D: '多值依赖' },
    answer: 'C',
    explanation: '1NF属性不可再分；2NF消除非主属性对主键的部分函数依赖；3NF在2NF基础上消除传递函数依赖（非主属性不依赖另一非主属性）。',
  },
  {
    id: 22,
    subject: '数据库',
    type: 'truefalse',
    difficulty: 1,
    text: '数据库索引可以加速查询，但会降低插入和更新操作的性能。',
    answer: '正确',
    explanation: '索引通过B+树等结构加速查询，但插入/更新/删除时需同时维护索引，增加写操作开销。索引是以写性能换读性能的优化手段。',
  },
  {
    id: 23,
    subject: '数据库',
    type: 'choice',
    difficulty: 2,
    text: 'SQL中，用于消除查询结果重复行的关键字是？',
    options: { A: 'UNIQUE', B: 'DISTINCT', C: 'DIFFERENT', D: 'NODUPLICATE' },
    answer: 'B',
    explanation: 'SELECT DISTINCT用于返回唯一不同的值，消除结果集重复行。例如：SELECT DISTINCT department FROM employees;',
  },
  {
    id: 24,
    subject: '数据库',
    type: 'choice',
    difficulty: 3,
    text: '数据库中，幻读问题可以通过哪种隔离级别解决？',
    options: { A: '读未提交', B: '读已提交', C: '可重复读', D: '串行化' },
    answer: 'D',
    explanation: '串行化是最高隔离级别，强制事务串行执行，解决脏读/不可重复读/幻读所有问题。可重复读通常无法防幻读（MySQL InnoDB用间隙锁例外）。',
  },
  {
    id: 25,
    subject: '数据库',
    type: 'short',
    difficulty: 2,
    text: '什么是聚簇索引和非聚簇索引？有什么区别？',
    answer: '聚簇索引叶节点存储实际数据行，非聚簇索引叶节点存储主键值（指针），查询时可能需要回表。',
    explanation: '聚簇索引按索引顺序物理排列数据，每张表只能有一个（通常是主键）。非聚簇索引单独存储，查询时先找主键再回表查数据。InnoDB主键即聚簇索引，二级索引均为非聚簇索引。',
  },
  // 计算机组成原理
  {
    id: 26,
    subject: '计算机组成原理',
    type: 'choice',
    difficulty: 1,
    text: 'CPU中，用于暂存当前正在执行指令的寄存器是？',
    options: { A: '程序计数器（PC）', B: '指令寄存器（IR）', C: '状态寄存器（PSW）', D: '存储器地址寄存器（MAR）' },
    answer: 'B',
    explanation: '指令寄存器（IR）保存当前正在执行的指令。PC保存下一条指令地址，MAR保存访问的内存地址，PSW保存处理器状态标志。',
  },
  {
    id: 27,
    subject: '计算机组成原理',
    type: 'choice',
    difficulty: 2,
    text: '存储器层次结构从快到慢、从小到大排列正确的是？',
    options: {
      A: '寄存器→Cache→内存→磁盘',
      B: 'Cache→寄存器→内存→磁盘',
      C: '内存→Cache→寄存器→磁盘',
      D: '磁盘→内存→Cache→寄存器',
    },
    answer: 'A',
    explanation: '速度和成本从高到低：寄存器(ps级)→Cache(ns级,KB-MB)→主存(ns级,GB)→磁盘(ms级,TB)，容量反之。',
  },
  {
    id: 28,
    subject: '计算机组成原理',
    type: 'truefalse',
    difficulty: 2,
    text: '流水线技术可以减少每条指令的执行时间。',
    answer: '错误',
    explanation: '流水线不减少单条指令延迟（因额外控制开销反而可能略增），而是通过并行执行多条指令的不同阶段，提高指令吞吐率（单位时间完成指令数）。',
  },
  {
    id: 29,
    subject: '计算机组成原理',
    type: 'choice',
    difficulty: 2,
    text: '采用补码表示有符号整数，8位二进制能表示的最小负整数为？',
    options: { A: '-127', B: '-128', C: '-255', D: '-256' },
    answer: 'B',
    explanation: '8位补码范围-128到+127。最小负数-128的补码为10000000。补码非对称，比原码多表示一个负数（没有-0）。',
  },
  {
    id: 30,
    subject: '计算机组成原理',
    type: 'short',
    difficulty: 3,
    text: '什么是Cache的局部性原理？它如何提高Cache命中率？',
    answer: '局部性原理分为时间局部性和空间局部性，是Cache有效工作的理论基础。',
    explanation: '时间局部性：近期访问的数据不久后可能再次访问（如循环变量）；空间局部性：访问某地址后附近地址也可能被访问（如数组遍历）。Cache按cache line整块载入，利用这两种局部性大幅提高命中率，减少访问主存次数。',
  },
  // 算法
  {
    id: 31,
    subject: '算法',
    type: 'choice',
    difficulty: 2,
    text: '动态规划求解0/1背包问题的时间复杂度为？（n为物品数，W为背包容量）',
    options: { A: 'O(n)', B: 'O(nW)', C: 'O(n²)', D: 'O(2^n)' },
    answer: 'B',
    explanation: '0/1背包DP需填充n×W表格，每格O(1)，总时间复杂度O(nW)，是伪多项式时间算法，远优于暴力O(2^n)。',
  },
  {
    id: 32,
    subject: '算法',
    type: 'choice',
    difficulty: 2,
    text: '贪心算法能得到最优解的经典问题是？',
    options: { A: '0/1背包问题', B: '旅行商问题（TSP）', C: '活动选择问题', D: '矩阵链乘问题' },
    answer: 'C',
    explanation: '活动选择问题（区间调度）按结束时间排序后贪心选取不冲突活动，可得最优解。0/1背包、TSP需DP或精确算法，矩阵链乘用DP。',
  },
  {
    id: 33,
    subject: '算法',
    type: 'truefalse',
    difficulty: 1,
    text: '分治算法总是比暴力枚举算法更高效。',
    answer: '错误',
    explanation: '分治不总是比暴力高效。若子问题重叠严重且无记忆化，分治可能更慢。效率取决于具体问题，且分治有递归栈空间额外开销。',
  },
  {
    id: 34,
    subject: '算法',
    type: 'choice',
    difficulty: 3,
    text: 'Dijkstra算法不适用于哪种情况？',
    options: { A: '有向图', B: '无向图', C: '含有负权边的图', D: '稠密图' },
    answer: 'C',
    explanation: 'Dijkstra基于贪心，假设已确定最短路径节点不再更新。负权边破坏此假设导致错误结果。含负权边应使用Bellman-Ford算法。',
  },
  {
    id: 35,
    subject: '算法',
    type: 'short',
    difficulty: 3,
    text: '说明动态规划与分治法的联系和区别。',
    answer: '两者都将问题分解为子问题，区别在于子问题是否重叠以及是否需记录子问题结果。',
    explanation: '联系：都将原问题分解为规模更小的子问题。区别：1.分治子问题独立不重叠，直接递归；DP子问题重叠，用表格/备忘录避免重复计算。2.DP要求最优子结构。3.DP通常用于优化问题。典型：归并排序是分治，斐波那契/背包是DP。',
  },
];

const SUBJECTS = ['全部', '数据结构', '操作系统', '计算机网络', '数据库', '计算机组成原理', '算法'];

const TYPE_LABEL: Record<Question['type'], string> = {
  choice: '选择题',
  truefalse: '判断题',
  short: '简答题',
};

const TYPE_COLOR: Record<Question['type'], string> = {
  choice: 'bg-blue-100 text-blue-700',
  truefalse: 'bg-purple-100 text-purple-700',
  short: 'bg-orange-100 text-orange-700',
};

const SUBJECT_COLOR: Record<string, string> = {
  '数据结构': 'bg-green-100 text-green-700',
  '操作系统': 'bg-red-100 text-red-700',
  '计算机网络': 'bg-cyan-100 text-cyan-700',
  '数据库': 'bg-yellow-100 text-yellow-700',
  '计算机组成原理': 'bg-indigo-100 text-indigo-700',
  '算法': 'bg-pink-100 text-pink-700',
};
function DifficultyStars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3].map((i) => (
        <svg
          key={i}
          className={`w-4 h-4 ${i <= level ? 'text-yellow-400' : 'text-gray-200'}`}
          fill="currentColor"
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

function StatCard({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col gap-1">
      <span className="text-2xl font-bold text-gray-800">{value}</span>
      <span className={`text-xs font-medium ${colorClass}`}>{label}</span>
    </div>
  );
}
export default function AdminQuestionBankPage() {
  const [activeSubject, setActiveSubject] = useState('全部');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return QUESTIONS.filter((q) => {
      const matchSubject = activeSubject === '全部' || q.subject === activeSubject;
      const matchSearch =
        search.trim() === '' ||
        q.text.includes(search.trim()) ||
        q.subject.includes(search.trim()) ||
        TYPE_LABEL[q.type].includes(search.trim());
      return matchSubject && matchSearch;
    });
  }, [activeSubject, search]);

  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of SUBJECTS.slice(1)) {
      counts[s] = QUESTIONS.filter((q) => q.subject === s).length;
    }
    return counts;
  }, []);

  const statColorMap: Record<string, string> = {
    '数据结构': 'text-green-700',
    '操作系统': 'text-red-700',
    '计算机网络': 'text-cyan-700',
    '数据库': 'text-yellow-700',
    '计算机组成原理': 'text-indigo-700',
    '算法': 'text-pink-700',
  };

  return (
    <div className="bg-gray-50">
      <div className="max-w-6xl mx-auto px-3 py-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">题库管理</h1>
          <p className="text-gray-500 text-sm">计算机科学专业核心课程题库，共 {QUESTIONS.length} 道题</p>
        </div>
        {/* Stats */}
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
          <StatCard label="全部题目" value={QUESTIONS.length} colorClass="text-gray-600" />
          {SUBJECTS.slice(1).map((s) => (
            <StatCard
              key={s}
              label={s}
              value={subjectCounts[s]}
              colorClass={statColorMap[s] ?? 'text-gray-600'}
            />
          ))}
        </div>
        {/* Filter Tabs + Search */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-6">
          <div className="flex flex-wrap gap-2 mb-4">
            {SUBJECTS.map((s) => (
              <button
                key={s}
                onClick={() => setActiveSubject(s)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  activeSubject === s
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {s}
                {s !== '全部' && (
                  <span className="ml-1.5 text-xs opacity-75">({subjectCounts[s]})</span>
                )}
              </button>
            ))}
          </div>
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="搜索题目内容、学科、题型..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
            />
          </div>
        </div>
        {/* Content Area */}
        <div className="flex gap-6">
          {/* Question List */}
          <div className="flex-1 min-w-0">
            {filtered.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center text-gray-400">
                未找到匹配的题目
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((q, idx) => (
                  <button
                    key={q.id}
                    onClick={() => setSelectedId(selectedId === q.id ? null : q.id)}
                    className={`w-full text-left bg-white rounded-xl border transition-all shadow-sm p-4 hover:border-indigo-300 hover:shadow-md ${
                      selectedId === q.id ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-gray-100'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-7 h-7 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLOR[q.type]}`}>
                            {TYPE_LABEL[q.type]}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${SUBJECT_COLOR[q.subject] ?? 'bg-gray-100 text-gray-600'}`}>
                            {q.subject}
                          </span>
                          <DifficultyStars level={q.difficulty} />
                        </div>
                        <p className="text-sm text-gray-800 leading-relaxed">{q.text}</p>
                      </div>
                      <svg
                        className={`flex-shrink-0 w-4 h-4 text-gray-400 mt-1 transition-transform ${selectedId === q.id ? 'rotate-90' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                    {/* Expanded Detail */}
                    {selectedId === q.id && (
                      <div className="mt-4 pt-4 border-t border-gray-100 text-left" onClick={(e) => e.stopPropagation()}>
                        {q.options && (
                          <div className="mb-3 space-y-1.5">
                            {(Object.entries(q.options) as [string, string][]).map(([key, val]) => (
                              <div
                                key={key}
                                className={`flex gap-2 text-sm px-3 py-2 rounded-lg ${
                                  key === q.answer
                                    ? 'bg-green-50 border border-green-200 text-green-800 font-medium'
                                    : 'bg-gray-50 text-gray-700'
                                }`}
                              >
                                <span className="font-bold w-5 flex-shrink-0">{key}.</span>
                                <span>{val}</span>
                                {key === q.answer && (
                                  <svg className="ml-auto w-4 h-4 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {!q.options && (
                          <div className="mb-3 px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800 font-medium">
                            <span className="text-green-600 font-bold">答案：</span>{q.answer}
                          </div>
                        )}
                        <div className="px-3 py-2 bg-blue-50 border border-blue-100 rounded-lg">
                          <p className="text-xs font-bold text-blue-600 mb-1">解析</p>
                          <p className="text-sm text-blue-900 leading-relaxed">{q.explanation}</p>
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* Sticky sidebar */}
          <aside className="hidden xl:block w-56 flex-shrink-0">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sticky top-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">学科分布</h3>
              <div className="space-y-2">
                {SUBJECTS.slice(1).map((s) => {
                  const count = subjectCounts[s];
                  const pct = Math.round((count / QUESTIONS.length) * 100);
                  const colorClass = SUBJECT_COLOR[s] ?? 'bg-gray-100 text-gray-600';
                  const bgBar = colorClass.split(' ')[0];
                  return (
                    <div key={s}>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>{s}</span>
                        <span className="font-medium">{count} 题</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${bgBar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400 text-center">
                当前筛选 {filtered.length} / {QUESTIONS.length} 题
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

