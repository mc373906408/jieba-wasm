# jieba-wasm

> [jieba-rs](https://github.com/messense/jieba-rs) 的 wasm binding

_编译成 WASM 摆脱编译 Node Addon 的烦恼_

# 🌐 Web Demo

在线体验: [jieba-wasm Web Demo](https://jieba-wasm.vercel.app/)

Web Demo 提供了完整的功能演示，包括：
- **中文分词**: 精确模式/全模式，每个词显示对应的词性标签
- **自定义词典**: 支持动态加载用户词典
- **TextRank 关键词提取**: 支持权重友好显示 (如: 11.4B 替代 1.14e+10)
- **词性过滤功能**: 支持28种词性标签的灵活过滤组合

# Usage
## Node.js
```js
const {
  cut,
  cut_all,
  cut_for_search,
  tokenize,
  add_word,
  load_user_dict,
  textrank_extract,
  textrank_extract_keywords,
} = require("jieba-wasm");
cut("中华人民共和国武汉市长江大桥", true);
// [ '中华人民共和国', '武汉市', '长江大桥' ]
cut_all("中华人民共和国武汉市长江大桥", true);
/*
[
  '中',         '中华',
  '中华人民',   '中华人民共和国',
  '华',         '华人',
  '人',         '人民',
  '人民共和国', '民',
  '共',         '共和',
  '共和国',     '和',
  '国',         '武',
  '武汉',       '武汉市',
  '汉',         '市',
  '市长',       '长',
  '长江',       '长江大桥',
  '江',         '大',
  '大桥',       '桥'
]
*/
cut_for_search("中华人民共和国武汉市长江大桥", true);
/*
[
  '中华',     '华人',
  '人民',     '共和',
  '共和国',   '中华人民共和国',
  '武汉',     '武汉市',
  '长江',     '大桥',
  '长江大桥'
]
*/
tokenize("中华人民共和国武汉市长江大桥", "default", true);
/*
[
  { word: '中华人民共和国', start: 0, end: 7 },
  { word: '武汉市', start: 7, end: 10 },
  { word: '长江大桥', start: 10, end: 14 }
]
*/
tokenize("中华人民共和国武汉市长江大桥", "search", true);
/*
[
  { word: '中华', start: 0, end: 2 },
  { word: '华人', start: 1, end: 3 },
  { word: '人民', start: 2, end: 4 },
  { word: '共和', start: 4, end: 6 },
  { word: '共和国', start: 4, end: 7 },
  { word: '中华人民共和国', start: 0, end: 7 },
  { word: '武汉', start: 7, end: 9 },
  { word: '武汉市', start: 7, end: 10 },
  { word: '长江', start: 10, end: 12 },
  { word: '大桥', start: 12, end: 14 },
  { word: '长江大桥', start: 10, end: 14 }
]
*/

cut("桥大江长市汉武的省北湖国和共民人华中");
/*
[
  '桥', '大江', '长',
  '市', '汉',   '武',
  '的', '省',   '北湖',
  '国', '和',   '共',
  '民', '人',   '华中'
]
*/
["桥大江长", "市汉武", "省北湖", "国和共民人华中"].map((word) => {
  add_word(word);
});
cut("桥大江长市汉武的省北湖国和共民人华中");
// ["桥大江长", "市汉武", "的", "省北湖", "国和共民人华中"];

with_dict("自动借书机 1 n"); // 导入自定义字典，词条格式：词语 词频 词性（可选），以换行符分隔
cut("你好我是一个自动借书机");
// ["你好", "我", "是", "一个", "自动借书机"];

// 推荐使用 load_user_dict - 要求提供词语和词性，自动分配高词频
load_user_dict(`自动借书机 n
机器人 n
人工智能 n`); // 提供词语和词性，会自动分配高词频(50000)确保优先级
cut("我是一个自动借书机器人，专注于人工智能研究");
// ["我", "是", "一个", "自动借书机", "器人", "，", "专注", "于", "人工智能", "研究"];

// load_user_dict 也支持自定义词频
load_user_dict(`深度学习 n
神经网络 30000 n
自然语言处理 25000 n`);
cut("深度学习和神经网络是自然语言处理的基础");
// ["深度学习", "和", "神经网络", "是", "自然语言处理", "的", "基础"];

// TextRank 关键词提取
const text = "人工智能技术在医疗健康领域的应用越来越广泛。深度学习算法可以帮助医生进行疾病诊断。";

// 基础关键词提取（不过滤词性）
const keywords = textrank_extract(text, 5);
console.log(keywords);
// [
//   { keyword: "学习", weight: 19000000000 },    // 在 Web Demo 中显示为 19.0B
//   { keyword: "医疗", weight: 16800000000 },    // 在 Web Demo 中显示为 16.8B
//   { keyword: "技术", weight: 14800000000 },    // 在 Web Demo 中显示为 14.8B
//   ...
// ]

// 🆕 v2.3.1: TextRank 默认启用 HMM，更好地识别新词和网络用语
// 例如："网红主播"、"直播带货" 等词汇会被正确识别

// 带词性过滤的关键词提取
const keywordsFiltered = textrank_extract_keywords(text, 3, ["n", "v"]);
console.log(keywordsFiltered);
// [
//   { keyword: "医疗", weight: 19300000000 },  // 名词，Web Demo 显示为 19.3B
//   { keyword: "学习", weight: 15600000000 },  // 动词，Web Demo 显示为 15.6B
//   { keyword: "技术", weight: 14200000000 }   // 名词，Web Demo 显示为 14.2B
// ]

// 更多词性过滤示例
textrank_extract_keywords(text, 5, ["n"]);        // 仅名词
textrank_extract_keywords(text, 5, ["n", "ns"]);  // 名词+地名
textrank_extract_keywords(text, 5, ["v", "a"]);   // 动词+形容词

// 权重显示格式 (在 Web Demo 中)
// >= 1B (十亿): 显示为 X.XB (如: 11.4B)
// >= 1M (百万): 显示为 X.XM (如: 250.0M)
// >= 1K (千): 显示为 X.XK (如: 123.0K)
// < 1K: 显示为 X.XX (如: 99.50)

// 词性标签说明 (基于实际测试发现28种词性，全部支持TextRank)
// 名词类: n(名词), nr(人名), ns(地名), nt(机构名), nz(专名)
// 动词类: v(动词), vn(名动词)
// 形容词: a(形容词)
// 时间数量: t(时间), m(数词)
// 其他常用: d(副词), r(代词), i(习语), l(惯用语)

// 推荐组合示例:
textrank_extract_keywords(text, 5, ["n", "v", "a"]);        // 核心内容
textrank_extract_keywords(text, 5, ["n", "nr", "ns", "nt"]); // 实体名称
textrank_extract_keywords(text, 5, ["v", "vn", "d"]);       // 动作行为
textrank_extract_keywords(text, 5, ["t", "m"]);             // 时间数量
```

## Browser
```ts
import init, { cut, load_user_dict, textrank_extract } from 'jieba-wasm';

// 重要：使用前必须初始化
await init();

cut("中华人民共和国武汉市长江大桥", true);
// [ '中华人民共和国', '武汉市', '长江大桥' ]

// 添加自定义词汇（推荐方式）
load_user_dict(`自动借书机 n
机器人 n
人工智能 n`);
cut("我是一个自动借书机器人");
// ["我", "是", "一个", "自动借书机", "器人"]

// TextRank 关键词提取
const keywords = textrank_extract("人工智能技术发展迅速", 3);
console.log(keywords);
// [{ keyword: "技术", weight: ... }, ...]
```

# 示例 Demo

## 安装依赖

安装 wasm-bindgen 和 wasm-opt

```bash
cargo install wasm-bindgen-cli --locked
cargo install wasm-opt --locked
```

## 前期准备

首先保证存在 rust 环境，然后运行以下命令
```bash
npm run build:cargo
npm run build
```

## 运行浏览器端示例
```bash
cd demo/web
npm install
npm run dev
```

# Piror Art

https://github.com/messense/jieba-rs
