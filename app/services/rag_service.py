"""
RAG检索增强服务 - 纯Python内存向量检索
不引入外部向量数据库，基于字符n-gram的简单相似度计算。
"""
import re
import logging
from typing import Dict, List
from collections import Counter

logger = logging.getLogger(__name__)


class RAGService:
    """基于关键词和n-gram的简易知识库检索服务 —— 轻量级RAG，无需外部向量数据库"""

    def __init__(self):
        self.knowledge_base: List[Dict] = []  # 内存文档库，按chunk索引

    async def add_document(self, content: str, metadata: dict):
        """添加文档到知识库（按段落/长度分块存储）"""
        chunks = self._split_text(content, chunk_size=500)
        for i, chunk in enumerate(chunks):
            if not chunk.strip():
                continue
            self.knowledge_base.append({
                "content": chunk,
                "metadata": {**metadata, "chunk_index": i},
            })
        logger.info(
            "知识库新增文档: %s，共 %d 个分块",
            metadata.get("source", "未知来源"),
            len(chunks),
        )

    async def search(self, query: str, top_k: int = 3) -> List[Dict]:
        """检索入口：遍历文档库计算相似度，返回Top-K最相关片段"""
        if not self.knowledge_base:
            return []

        scored: List[Dict] = []
        for doc in self.knowledge_base:
            sim = self._compute_similarity(query, doc["content"])
            if sim > 0:
                scored.append({
                    "content": doc["content"],
                    "metadata": doc["metadata"],
                    "score": round(sim, 4),
                })

        # 按相似度降序排列
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]

    async def get_stats(self) -> Dict:
        """返回知识库统计信息"""
        total_chunks = len(self.knowledge_base)
        sources = set()
        total_chars = 0
        for doc in self.knowledge_base:
            sources.add(doc["metadata"].get("source", "未知"))
            total_chars += len(doc["content"])

        return {
            "total_chunks": total_chunks,
            "total_sources": len(sources),
            "total_characters": total_chars,
            "sources": list(sources),
        }

    async def clear(self):
        """清空知识库"""
        self.knowledge_base.clear()
        logger.info("知识库已清空")

    # ------------------------------------------------------------------
    # 内部方法
    # ------------------------------------------------------------------

    @staticmethod
    def _split_text(text: str, chunk_size: int = 500) -> List[str]:
        """智能分块：优先按段落切分，段落过长时按句子边界二次切分，保证语义完整性"""
        # 先按段落切分
        paragraphs = re.split(r"\n\s*\n", text)
        chunks: List[str] = []
        current = ""

        for para in paragraphs:
            para = para.strip()
            if not para:
                continue

            # 当前块加上新段落不超限，合并
            if len(current) + len(para) + 2 <= chunk_size:
                current = f"{current}\n\n{para}" if current else para
            else:
                # 先保存当前块
                if current:
                    chunks.append(current.strip())

                # 段落本身超限，按字符数强制切分
                if len(para) > chunk_size:
                    sentences = re.split(r"(?<=[。！？.!?\n])", para)
                    current = ""
                    for sent in sentences:
                        if len(current) + len(sent) <= chunk_size:
                            current += sent
                        else:
                            if current:
                                chunks.append(current.strip())
                            current = sent
                else:
                    current = para

        if current.strip():
            chunks.append(current.strip())

        return chunks

    @staticmethod
    def _tokenize(text: str) -> List[str]:
        """简单分词：中文按字，英文按单词，提取2-gram"""
        # 去除标点，保留中文字符和英文单词
        text = re.sub(r"[^一-鿿\w]", " ", text)
        tokens = []

        # 英文单词
        english_words = re.findall(r"[a-zA-Z]+", text)
        tokens.extend([w.lower() for w in english_words])

        # 中文字符
        chinese_chars = re.findall(r"[一-鿿]", text)
        tokens.extend(chinese_chars)

        # 中文 bigram
        for i in range(len(chinese_chars) - 1):
            tokens.append(chinese_chars[i] + chinese_chars[i + 1])

        return tokens

    def _compute_similarity(self, query: str, text: str) -> float:
        """相似度计算：Jaccard变体 + F-score风格，偏向召回率以提高检索覆盖率"""
        query_tokens = self._tokenize(query)
        text_tokens = self._tokenize(text)

        if not query_tokens or not text_tokens:
            return 0.0

        query_counter = Counter(query_tokens)
        text_counter = Counter(text_tokens)

        # 计算交集词频之和
        intersection = sum(
            min(query_counter[t], text_counter[t]) for t in query_counter
        )

        # 分母：query总token数（召回率导向）
        query_total = sum(query_counter.values())
        if query_total == 0:
            return 0.0

        # 也考虑文本中的匹配比例
        text_total = sum(text_counter.values())
        if text_total == 0:
            return 0.0

        # 组合：匹配token数 / min(query长度, text长度) * 权重
        recall = intersection / query_total
        precision = intersection / text_total
        # F-score 风格，偏向 recall
        if recall + precision == 0:
            return 0.0
        score = (1.5 * recall * precision) / (0.5 * recall + precision)
        return score


# 全局单例
rag_service = RAGService()
