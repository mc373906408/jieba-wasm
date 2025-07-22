use jieba_rs::{Jieba, TextRank, KeywordExtract, KeywordExtractConfig};
use serde::{Deserialize, Serialize};
use std::{io::{BufReader}, sync::{LazyLock, Mutex}};
use wasm_bindgen::prelude::*;

#[derive(Serialize)]
struct KeywordResult {
    keyword: String,
    weight: f64,
}

// When the `wee_alloc` feature is enabled, use `wee_alloc` as the global
// allocator.
#[cfg(feature = "wee_alloc")]
#[global_allocator]
static ALLOC: wee_alloc::WeeAlloc = wee_alloc::WeeAlloc::INIT;

#[derive(Serialize, Deserialize)]
pub struct RetToken<'a> {
    /// Word of the token
    pub word: &'a str,
    /// Unicode start position of the token
    pub start: usize,
    /// Unicode end position of the token
    pub end: usize,
}

static JIEBA: LazyLock<Mutex<Jieba>> = LazyLock::new(|| Mutex::new(Jieba::new()));
static TEXTRANK: LazyLock<TextRank> = LazyLock::new(|| {
    // Create custom config with HMM enabled by default
    let config = KeywordExtractConfig::builder()
        .use_hmm(true)
        .build()
        .unwrap();
    TextRank::new(5, config)  // Use default span of 5
});

#[wasm_bindgen]
pub fn cut(text: &str, hmm: Option<bool>) -> Vec<JsValue> {
    let words = JIEBA.lock().unwrap().cut(text, hmm.unwrap_or(true));
    words.into_iter().map(JsValue::from).collect()
}

#[wasm_bindgen]
pub fn cut_all(text: &str) -> Vec<JsValue> {
    let words = JIEBA.lock().unwrap().cut_all(text);
    words.into_iter().map(JsValue::from).collect()
}

#[wasm_bindgen]
pub fn cut_for_search(text: &str, hmm: Option<bool>) -> Vec<JsValue> {
    let words = JIEBA
        .lock()
        .unwrap()
        .cut_for_search(text, hmm.unwrap_or(true));
    words.into_iter().map(JsValue::from).collect()
}

#[wasm_bindgen]
pub fn tokenize(text: &str, mode: &str, hmm: Option<bool>) -> Result<Vec<JsValue>, JsValue> {
    let mode_enum: jieba_rs::TokenizeMode;
    let mode = mode.to_lowercase();
    if mode == "search" {
        mode_enum = jieba_rs::TokenizeMode::Search;
    } else if mode == "default" {
        mode_enum = jieba_rs::TokenizeMode::Default;
    } else {
        return Err(JsValue::from_str(
            "Only `default` or `search` mode is valid",
        ));
    }
    let tokens = JIEBA
        .lock()
        .unwrap()
        .tokenize(text, mode_enum, hmm.unwrap_or(true));
    let ret_tokens = tokens
        .into_iter()
        .map(|tok| {
            let t = RetToken {
                word: tok.word,
                start: tok.start,
                end: tok.end,
            };
            serde_wasm_bindgen::to_value(&t).unwrap()
        })
        .collect();
    Ok(ret_tokens)
}

#[wasm_bindgen]
pub fn add_word(word: &str, freq: Option<usize>, tag: Option<String>) -> usize {
    let option_str_ref = tag.as_deref();

    JIEBA.lock().unwrap().add_word(word, freq, option_str_ref)
}

#[derive(Serialize, Deserialize)]
pub struct RetTag<'a> {
    word: &'a str,
    tag: &'a str,
}

#[wasm_bindgen]
pub fn tag(sentence: &str, hmm: Option<bool>) -> Vec<JsValue> {
    let jieba = JIEBA.lock().unwrap();
    let tags = jieba.tag(sentence, hmm.unwrap_or(true));
    let ret_tags = tags
        .into_iter()
        .map(|t| {
            let r = RetTag {
                tag: t.tag,
                word: t.word,
            };
            serde_wasm_bindgen::to_value(&r).unwrap()
        })
        .collect();
    ret_tags
}

#[wasm_bindgen]
pub fn with_dict(dict: &str) -> Result<(), JsValue> {
    let mut jieba = JIEBA.lock().unwrap();

    let mut dict_reader = BufReader::new(dict.as_bytes());

    jieba.load_dict(&mut dict_reader).map_err(|e| JsValue::from_str(&e.to_string()))?;
    Ok(())
}

/// Load user dictionary with automatic high frequency assignment
/// This function requires both word and part-of-speech tag for each entry.
/// Words added through this function will automatically get a high frequency (50000)
/// to ensure they have higher priority than built-in dictionary words.
///
/// # Arguments
/// * `user_dict` - A string containing words separated by newlines. Each line should contain:
///   - Word and tag separated by space: "词语 词性"
///   - Word, frequency, and tag separated by spaces: "词语 词频 词性"
///
/// # Example
/// ```javascript
/// // Load user dictionary with tags (frequency will be set to 50000 automatically)
/// load_user_dict(`自动借书机 n
/// 机器人 n
/// 人工智能 n`);
///
/// // Custom frequency also supported
/// load_user_dict(`深度学习 n
/// 神经网络 30000 n
/// 自然语言处理 25000 n`);
/// ```
#[wasm_bindgen]
pub fn load_user_dict(user_dict: &str) -> Result<(), JsValue> {
    const DEFAULT_HIGH_FREQ: usize = 50000;
    let mut jieba = JIEBA.lock().unwrap();

    // Process each line of the user dictionary
    for line in user_dict.lines() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }

        let parts: Vec<&str> = line.split_whitespace().collect();
        match parts.len() {
            // Word and tag provided, use high default frequency
            2 => {
                let word = parts[0];
                let tag = parts[1];
                jieba.add_word(word, Some(DEFAULT_HIGH_FREQ), Some(tag));
            }
            // Word, frequency, and tag provided
            3 => {
                let word = parts[0];
                let freq = parts[1].parse::<usize>()
                    .map_err(|e| JsValue::from_str(&format!("Invalid frequency '{}': {}", parts[1], e)))?;
                let tag = parts[2];
                jieba.add_word(word, Some(freq), Some(tag));
            }
            // Invalid format
            _ => {
                return Err(JsValue::from_str(&format!("Invalid word entry: '{}'. Expected format: 'word tag' or 'word frequency tag'", line)));
            }
        }
    }

    Ok(())
}

/// Extract keywords using TextRank algorithm
///
/// This function uses the TextRank algorithm to extract the most important keywords
/// from the given text. TextRank is a graph-based ranking algorithm that identifies
/// keywords based on their co-occurrence relationships within the text.
///
/// # Arguments
/// * `text` - The text to extract keywords from
/// * `top_k` - Number of top keywords to return
/// * `allowed_pos` - Optional array of allowed part-of-speech tags (e.g., ["n", "v", "ns"])
///
/// # Returns
/// Array of keyword objects with `keyword` and `weight` properties
///
/// # Example
/// ```javascript
/// const keywords = textrank_extract_keywords(
///     "此外，公司拟对全资子公司吉林欧亚置业有限公司增资4.3亿元",
///     5,
///     ["n", "ns", "v"]
/// );
/// console.log(keywords);
/// // [
/// //   { keyword: "公司", weight: 0.123 },
/// //   { keyword: "增资", weight: 0.098 },
/// //   ...
/// // ]
/// ```
#[wasm_bindgen]
pub fn textrank_extract_keywords(text: &str, top_k: usize, allowed_pos: Option<Vec<JsValue>>) -> Vec<JsValue> {
    let jieba = JIEBA.lock().unwrap();

    // Convert JsValue array to Vec<String>
    let allowed_pos_vec = match allowed_pos {
        Some(pos_array) => {
            pos_array.into_iter()
                .filter_map(|val| val.as_string())
                .collect()
        }
        None => vec![]
    };

    let keywords = TEXTRANK.extract_keywords(&jieba, text, top_k, allowed_pos_vec);

    keywords.into_iter()
        .map(|keyword| {
            let result = KeywordResult {
                keyword: keyword.keyword,
                weight: keyword.weight,
            };
            serde_wasm_bindgen::to_value(&result).unwrap()
        })
        .collect()
}

/// Extract keywords using TextRank algorithm (simplified version)
///
/// This is a simplified version of textrank_extract_keywords that doesn't filter
/// by part-of-speech tags and extracts keywords from all word types.
///
/// # Arguments
/// * `text` - The text to extract keywords from
/// * `top_k` - Number of top keywords to return
///
/// # Returns
/// Array of keyword objects with `keyword` and `weight` properties
///
/// # Example
/// ```javascript
/// const keywords = textrank_extract("今天天气很好，适合出去散步", 3);
/// console.log(keywords);
/// // [
/// //   { keyword: "天气", weight: 0.156 },
/// //   { keyword: "散步", weight: 0.134 },
/// //   { keyword: "今天", weight: 0.112 }
/// // ]
/// ```
#[wasm_bindgen]
pub fn textrank_extract(text: &str, top_k: usize) -> Vec<JsValue> {
    textrank_extract_keywords(text, top_k, None)
}
