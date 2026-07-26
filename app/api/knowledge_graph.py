"""
知识图谱 API 端点
提供机器学习领域知识图谱的查询、学习顺序推荐与可视化能力。
"""
from fastapi import APIRouter, HTTPException, Query

from app.services.knowledge_graph import ml_knowledge_graph

router = APIRouter(prefix="/api/knowledge-graph", tags=["知识图谱"])

# 模块加载时构建单例图谱（只读，无需重复创建）
_kg = ml_knowledge_graph()


@router.get("/graph")
async def get_graph():
    """获取完整的机器学习知识图谱数据（节点 + 边）"""
    return _kg.to_dict()


@router.get("/learning-order")
async def get_learning_order(target: str = Query(..., description="目标知识点 ID")):
    """根据目标知识点推荐学习顺序（拓扑排序）"""
    if target not in _kg.nodes:
        raise HTTPException(status_code=404, detail=f"知识点 '{target}' 不存在")
    order_ids = _kg.get_learning_order(target)
    order_nodes = [_kg.nodes[nid] for nid in order_ids]
    return {"target": target, "learning_order": order_nodes}


@router.get("/related")
async def get_related(
    node: str = Query(..., description="知识点 ID"),
    depth: int = Query(2, ge=1, le=5, description="搜索深度"),
):
    """BFS遍历获取指定知识点的相关节点及关系"""
    if node not in _kg.nodes:
        raise HTTPException(status_code=404, detail=f"知识点 '{node}' 不存在")
    related = _kg.get_related(node, max_depth=depth)
    return {"node": node, "related": related}


@router.get("/mermaid")
async def get_mermaid():
    """导出知识图谱的 Mermaid 可视化代码"""
    return {"mermaid": _kg.to_mermaid()}


@router.get("/stats")
async def get_stats():
    """获取知识图谱的节点和边统计信息"""
    return _kg.get_stats()
