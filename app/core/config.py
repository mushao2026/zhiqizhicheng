from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # DeepSeek API
    DEEPSEEK_API_KEY: str
    DEEPSEEK_BASE_URL: str = "https://api.deepseek.com/v1"
    DEEPSEEK_MODEL: str = "deepseek-chat"

    # 讯飞星火大模型 API（HTTP 接口，OpenAI 兼容）
    XFYUN_API_PASSWORD: str
    XFYUN_BASE_URL: str = "https://spark-api-open.xf-yun.com/v1"
    XFYUN_MODEL: str = "generalv3"

    # 讯飞数字人配置
    XFYUN_VIRTUAL_HUMAN_APPID: str
    XFYUN_VIRTUAL_HUMAN_API_KEY: str
    XFYUN_VIRTUAL_HUMAN_API_SECRET: str

    # 讯飞语音合成(TTS)配置
    XFYUN_TTS_APPID: str = ""
    XFYUN_TTS_API_KEY: str = ""
    XFYUN_TTS_API_SECRET: str = ""

    # 讯飞语音听写(STT)配置
    XFYUN_STT_APPID: str = ""
    XFYUN_STT_API_KEY: str = ""
    XFYUN_STT_API_SECRET: str = ""

    # Database (使用SQLite代替PostgreSQL)
    DATABASE_URL: str = "sqlite:///./autolearning.db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # SMTP邮件配置
    SMTP_HOST: str = ""
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""

    # CORS - 使用字符串，然后手动分割
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://localhost:8000,http://localhost:5175,http://localhost:5177,http://localhost:5179"

    # Environment
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    class Config:
        env_file = ".env"
        case_sensitive = True

    @property
    def cors_origins_list(self) -> List[str]:
        """将CORS_ORIGINS字符串转换为列表"""
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]


settings = Settings()
