"use client";
import { useState, use, cache, useOptimistic, useDeferredValue } from "react";
import init, { cut, with_dict, load_user_dict, textrank_extract, textrank_extract_keywords, tag } from "jieba-wasm";

const wasmInit = init();

const Tag = (props: { content: string }) => (
  <span className="break-keep h-[36px] bg-blue-100 text-blue-800 text-sm font-medium m-2 px-4 py-2 rounded">
    {props.content}
  </span>
);

const TagWithPos = (props: { word: string; pos: string }) => (
  <span className="break-keep bg-blue-100 text-blue-800 text-sm font-medium m-2 px-3 py-2 rounded-lg border border-blue-200 hover:bg-blue-200 transition-colors">
    <span className="font-medium">{props.word}</span>
    <span className="ml-1 text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
      {props.pos}
    </span>
  </span>
);

export function Demo() {
  const [message, setMessage] = useState("");
  const [auto, setAuto] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [tagResults, setTagResults] = useState<Array<{word: string, tag: string}>>([]);
  const [dict, setDict] = useState("");
  const [dictError, setDictError] = useState("");
  const [keywords, setKeywords] = useState<Array<{keyword: string, weight: number}>>([]);
  const [keywordCount, setKeywordCount] = useState(5);
  const [allowedPos, setAllowedPos] = useState<string[]>([]);
  const [posFilter, setPosFilter] = useState("");

  const handleCut = (message: string) => {
    const newResult = cut(message, true);
    setResults([...newResult]);

    // 同时进行词性标注
    const taggedResult = tag(message, true);
    setTagResults([...taggedResult]);

    // 同时提取关键词
    if (message.trim()) {
      let extractedKeywords;
      if (allowedPos.length > 0) {
        // 使用词性过滤
        extractedKeywords = textrank_extract_keywords(message, keywordCount, allowedPos);
      } else {
        // 不过滤词性
        extractedKeywords = textrank_extract(message, keywordCount);
      }
      setKeywords(extractedKeywords);
    }
  };

  const handleDictChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDict(e.target.value);
  };

  const handleDictSubmit = () => {
    try {
      load_user_dict(dict); // 使用 load_user_dict 而不是 with_dict，支持只提供词语
      setDictError("");
      handleCut(message); // 重新分词以应用新字典
    } catch (error) {
      setDictError(error instanceof Error ? error.message : String(error));
    }
  };

  const handlePosFilterChange = (value: string) => {
    setPosFilter(value);
    // 解析词性过滤器，支持逗号分隔
    const posArray = value.trim() ? value.split(',').map(pos => pos.trim()).filter(pos => pos) : [];
    setAllowedPos(posArray);
  };

  // 格式化权重显示
  const formatWeight = (weight: number): string => {
    if (weight >= 1000000000) {
      return (weight / 1000000000).toFixed(1) + 'B';
    } else if (weight >= 1000000) {
      return (weight / 1000000).toFixed(1) + 'M';
    } else if (weight >= 1000) {
      return (weight / 1000).toFixed(1) + 'K';
    } else {
      return weight.toFixed(2);
    }
  };

  const splitWords = useDeferredValue(results);
  const splitWordsWithPos = useDeferredValue(tagResults);

  use(wasmInit);

  return (
    <div className="p-16 w-1/2 mx-auto min-w-[500px]">
      <h1 className="text-3xl font-bold">jieba-wasm 浏览器端演示</h1>

      <div className="mt-8">
        <label
          htmlFor="dict"
          className="block mb-2 text-sm font-medium text-gray-900"
        >
          自定义字典
        </label>
        <textarea
          value={dict}
          onChange={handleDictChange}
          id="dict"
          rows={4}
          className="block p-2.5 w-full text-sm text-gray-900 bg-gray-50 rounded-lg border border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          placeholder="每行一个词条，支持以下格式：&#10;1. 词语+词性（推荐）：自动借书机 n&#10;2. 词语+词频+词性：自动借书机 30000 n"
        ></textarea>
        {dictError && (
          <p className="mt-2 text-sm text-red-600">{dictError}</p>
        )}
        <button
          onClick={handleDictSubmit}
          type="button"
          className="mt-4 text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 px-5 py-2.5 me-2 mb-2"
        >
          导入字典
        </button>
      </div>

      <div className="mt-8">
        <label
          htmlFor="message"
          className="block mb-2 text-sm font-medium text-gray-900"
        >
          原文
        </label>
        <textarea
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (auto) {
              handleCut(e.target.value);
            }
          }}
          id="message"
          rows={4}
          className="block p-2.5 w-full text-sm text-gray-900 bg-gray-50 rounded-lg border border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          placeholder="输入要分词的内容"
        ></textarea>
      </div>

      {/* TextRank 设置 */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium text-gray-900 mb-3">TextRank 关键词提取设置</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="keywordCount" className="block text-sm font-medium text-gray-700 mb-1">
              关键词数量
            </label>
            <input
              id="keywordCount"
              type="number"
              min="1"
              max="20"
              value={keywordCount}
              onChange={(e) => setKeywordCount(parseInt(e.target.value) || 5)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="posFilter" className="block text-sm font-medium text-gray-700 mb-1">
              词性过滤 (可选)
            </label>
            <input
              id="posFilter"
              type="text"
              value={posFilter}
              onChange={(e) => handlePosFilterChange(e.target.value)}
              placeholder="例如: n,v,ns (逗号分隔)"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div>
              <p><strong>名词类:</strong> n(名词), nr(人名), ns(地名), nt(机构名), nz(专名)</p>
              <p><strong>动词类:</strong> v(动词), vn(名动词)</p>
              <p><strong>形容词:</strong> a(形容词)</p>
            </div>
            <div>
              <p><strong>时间数量:</strong> t(时间), m(数词)</p>
              <p><strong>其他:</strong> d(副词), r(代词), i(习语), l(惯用语)</p>
              <p><strong>推荐组合:</strong> n,v,a (核心内容) | n,nr,ns,nt (实体名称)</p>
            </div>
          </div>
          <p className="mt-1">💡 留空表示不过滤词性，提取所有类型的关键词</p>
        </div>
      </div>

      <div className="flex gap-2 items-center font-medium text-sm">
        <button
          onClick={() => {
            handleCut(message);
          }}
          type="button"
          className="mt-4 text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus:ring-4 focus:ring-blue-300  px-5 py-2.5 me-2 mb-2"
        >
          分词 & 关键词提取
        </button>
        <div className="relative flex items-start">
          <div className="flex h-6 items-center">
            <input
              id="auto"
              name="auto"
              type="checkbox"
              checked={auto}
              onChange={(e) => {
                setAuto(e.target.checked);
              }}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
            />
          </div>
          <div className="ml-3 text-sm leading-6">
            <label htmlFor="auto" className="font-medium text-gray-900">
              自动分词
            </label>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <p className="block text-sm font-medium text-gray-900">分词结果 (含词性标注)</p>
        <div className="block leading-10 py-2 w-full min-h-[200px] gap-x-2 gap-y-2">
          {splitWordsWithPos.map((item, index) => (
            <TagWithPos key={message + item.word + index} word={item.word} pos={item.tag} />
          ))}
        </div>
      </div>

      {keywords.length > 0 && (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-2">
            <p className="block text-sm font-medium text-gray-900">
              关键词提取 (TextRank)
            </p>
            <div className="text-xs text-gray-500">
              {allowedPos.length > 0 ? (
                <span>词性过滤: {allowedPos.join(', ')}</span>
              ) : (
                <span>无词性过滤</span>
              )}
              <span className="ml-2">共 {keywords.length} 个关键词</span>
            </div>
          </div>
          <div className="block leading-10 py-2 w-full min-h-[100px] gap-x-2 gap-y-2">
            {keywords.map((item, index) => (
              <span
                key={item.keyword + index}
                className="inline-block bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full mr-2 mb-2 cursor-help"
                title={`排名: ${index + 1} | 权重: ${formatWeight(item.weight)}`}
              >
                <span className="text-green-600 font-bold mr-1">{index + 1}.</span>
                {item.keyword}
              </span>
            ))}
          </div>
          <div className="text-xs text-gray-400 mt-2">
            💡 提示: 鼠标悬停在关键词上可查看详细权重信息
          </div>
        </div>
      )}
    </div>
  );
}
