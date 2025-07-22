# v2.3.1
- **jieba-rs 升级**: 从 v0.7.0 升级到 v0.7.4，带来重要性能和功能改进
- **性能优化**: 使用 `thread_local!` 替代 `lazy_static!`，优化内存分配策略
- **新增功能**: 添加 `has_word()`, `clear()`, `load_default_dict()` 方法
- **TextRank 增强**: 完整支持28种词性标签的关键词提取和过滤
- **Web Demo 增强**: 添加词性过滤功能和详细使用说明
- **用户体验改进**: 权重显示格式化 (11.4B 替代 1.14e+10)，更加直观易懂
- **分词结果增强**: 每个分词结果都显示对应的词性标签，提供更丰富的语言信息
- **TextRank 优化**: 默认启用 HMM，显著提升新词和网络用语的识别准确性
- **代码结构优化**: 引入 `jieba-macros` 宏包，使用 workspace 管理依赖

# v2.3.0
-  add `with_dict` funtion [#14][#12](https://github.com/fengkx/jieba-wasm/pull/14)

# v2.2.0
- Add tag function [#12](https://github.com/fengkx/jieba-wasm/pull/12)
- Enable hmm by default in `cut`, `cut_for_search`, `tokenize` and `tag` function [13bcc7e](https://github.com/fengkx/jieba-wasm/commit/13bcc7e)

# v2.1.1
Fix wasm-opt process, provided smaller wasm file [e66e29a](https://github.com/fengkx/jieba-wasm/commit/e66e29a).

# v2.1.0
- Add deno exports condition and `deno`subpath exports [#9](https://github.com/fengkx/jieba-wasm/pull/9)
- Add npm provenance statements

# v2.0.1
- Add dedicated export paths for Node.js and web versions in package.json. Reorder exports field [#8](https://github.com/fengkx/jieba-wasm/pull/8)

# v2.0.0
- Switch to exports field instead of subpath import [(#6)](https://github.com/fengkx/jieba-wasm/pull/6)

Instead of
```javascript
import init, {cut} from 'jieba-wasm/pkg/web/jieba_rs_wasm';
```
Use 
```typescript
import init, {cut} from 'jieba-wasm';
```

More info on exports field https://nodejs.org/api/packages.html#community-conditions-definitions and typescript [customCondition config](https://nodejs.org/api/packages.html#community-conditions-definitions)


# v1.0.0
- Stable semver version
- compress data at build time shrink wasm about 3MB
- add deno build at `pkg/deno` dir
- add better documentation and github page playground
