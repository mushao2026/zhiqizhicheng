"""
知识库管理API - RAG检索增强接口
"""
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

from app.agents.context import SharedContext
from app.api.auth import get_current_user
from app.models import User
from app.services.rag_service import rag_service

router = APIRouter(prefix="/api/knowledge", tags=["知识库"])


# ====================================================================
# 请求模型
# ====================================================================


class AddDocumentRequest(BaseModel):
    """添加文档请求体"""
    content: str = Field(..., description="文档内容")
    metadata: dict = Field(
        default_factory=dict,
        description="文档元数据，如 source、title、author 等",
    )


# ====================================================================
# 接口
# ====================================================================


@router.post("/add")
async def add_document(
    req: AddDocumentRequest,
    current_user: User = Depends(get_current_user),
):
    """向知识库添加文档，按句子分块进行向量化存储"""
    await rag_service.add_document(req.content, req.metadata)
    stats = await rag_service.get_stats()
    return {
        "message": "文档已添加到知识库",
        "stats": stats,
    }


@router.get("/search")
async def search_knowledge(
    q: str = Query(..., description="检索查询文本"),
    top_k: int = Query(default=3, ge=1, le=20, description="返回结果数量"),
    current_user: User = Depends(get_current_user),
):
    """根据查询文本检索知识库，返回最相关的文档片段"""
    results = await rag_service.search(q, top_k=top_k)
    return {
        "query": q,
        "top_k": top_k,
        "results": results,
        "total_found": len(results),
    }


@router.get("/stats")
async def get_knowledge_stats(
    current_user: User = Depends(get_current_user),
):
    """获取知识库当前文档数量和向量统计信息"""
    stats = await rag_service.get_stats()
    return stats


@router.delete("/clear")
async def clear_knowledge(
    current_user: User = Depends(get_current_user),
):
    """清空知识库中的所有文档和向量索引"""
    await rag_service.clear()
    return {"message": "知识库已清空"}
