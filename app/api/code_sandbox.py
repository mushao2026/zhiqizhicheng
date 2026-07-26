"""
代码执行沙箱 API
提供安全的代码执行环境（仅支持 Python）
"""

import tempfile
import subprocess
import sys
import time
import os
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api/sandbox", tags=["代码沙箱"])


class CodeExecuteRequest(BaseModel):
    """代码执行请求"""
    code: str
    language: str = "python"
    input_data: str = ""


# 危险关键词黑名单（仅限真正有系统破坏风险的操作）
BLOCKED_KEYWORDS = [
    "import subprocess",
    "import ctypes",
    "import signal",
    "import multiprocessing",
    "from subprocess",
    "from ctypes",
    "from signal",
    "from multiprocessing",
    "os.system(",
    "os.popen(",
    "os.execv(",
    "os.execl(",
    "os.remove(",
    "os.unlink(",
    "os.rmdir(",
    "os.rename(",
    "os.makedirs(",
    "os.removedirs(",
    "__import__(",
    "compile(",
]


def check_code_safety(code: str) -> tuple[bool, str]:
    """
    检查代码安全性
    返回 (is_safe, error_message)
    """
    code_lower = code.lower()
    for keyword in BLOCKED_KEYWORDS:
        if keyword.lower() in code_lower:
            return False, f"安全限制：检测到禁止使用的操作 '{keyword}'，沙箱不允许执行系统级操作。"
    return True, ""


@router.post("/execute")
async def execute_code(request: CodeExecuteRequest):
    """在沙箱中安全执行用户提交的 Python 代码，超时 10 秒自动终止"""
    if request.language.lower() != "python":
        return {
            "success": False,
            "output": "",
            "error": f"不支持的语言: {request.language}，目前仅支持 Python",
            "execution_time": 0.0,
        }

    # 安全检查
    is_safe, error_msg = check_code_safety(request.code)
    if not is_safe:
        return {
            "success": False,
            "output": "",
            "error": error_msg,
            "execution_time": 0.0,
        }

    tmp_file_path = None
    try:
        # 写入临时文件
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".py", delete=False, encoding="utf-8"
        ) as tmp_file:
            tmp_file.write(request.code)
            tmp_file_path = tmp_file.name

        start_time = time.time()

        # 使用 subprocess 执行
        result = subprocess.run(
            [sys.executable, tmp_file_path],
            input=request.input_data,
            capture_output=True,
            text=True,
            timeout=10,
            cwd=tempfile.gettempdir(),
            env={
                "PATH": os.environ.get("PATH", ""),
                "PYTHONIOENCODING": "utf-8",
                "TEMP": os.environ.get("TEMP", tempfile.gettempdir()),
                "TMP": os.environ.get("TMP", tempfile.gettempdir()),
            },
        )

        execution_time = time.time() - start_time

        if result.returncode == 0:
            return {
                "success": True,
                "output": result.stdout,
                "error": "",
                "execution_time": round(execution_time, 3),
            }
        else:
            return {
                "success": False,
                "output": result.stdout,
                "error": result.stderr,
                "execution_time": round(execution_time, 3),
            }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "output": "",
            "error": "执行超时（超过10秒限制）",
            "execution_time": 10.0,
        }
    except Exception as e:
        return {
            "success": False,
            "output": "",
            "error": f"执行错误: {str(e)}",
            "execution_time": 0.0,
        }
    finally:
        # 清理临时文件
        if tmp_file_path and os.path.exists(tmp_file_path):
            try:
                os.unlink(tmp_file_path)
            except OSError:
                pass


@router.get("/languages")
async def get_supported_languages():
    """获取沙箱支持的编程语言列表"""
    return [
        {"id": "python", "name": "Python", "version": "3.x"},
    ]
