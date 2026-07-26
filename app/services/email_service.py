"""
QQ邮箱发送服务
通过SMTP真实发送，未配置时返回预览内容供演示。
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Any
from app.core.config import settings


class EmailService:
    """邮件发送服务"""

    async def send_report_email(
        self,
        to_email: str,
        report_data: Dict[str, Any],
        subject: str = "学习评估报告"
    ) -> Dict[str, Any]:
        """
        发送学习报告到指定邮箱

        使用HTML模板生成邮件正文，通过SMTP发送
        """
        html_body = report_data.get("html_body") or self._build_report_html(report_data, subject)
        return await self._deliver_email(to_email, subject, html_body)

    async def send_wrong_question_summary_email(
        self,
        to_email: str,
        report_data: Dict[str, Any],
        subject: str = "错题学习总结"
    ) -> Dict[str, Any]:
        """发送错题学习总结到指定邮箱。"""
        html_body = report_data.get("html_body") or self._build_wrong_question_summary_html(report_data, subject)
        return await self._deliver_email(to_email, subject, html_body)

    async def _deliver_email(
        self,
        to_email: str,
        subject: str,
        html_body: str
    ) -> Dict[str, Any]:
        """统一执行真实发送或预览模式。"""
        smtp_host = getattr(settings, 'SMTP_HOST', None)
        smtp_user = getattr(settings, 'SMTP_USER', None)
        smtp_password = getattr(settings, 'SMTP_PASSWORD', None)

        if smtp_host and smtp_user and smtp_password:
            result = await self._send_via_smtp(
                to_email=to_email,
                subject=f"【Cogito】{subject}",
                html_body=html_body,
                smtp_host=smtp_host,
                smtp_user=smtp_user,
                smtp_password=smtp_password
            )
            result["mode"] = "smtp"
        else:
            # SMTP未配置，返回邮件内容供前端预览
            result = {
                "success": True,
                "mode": "preview",
                "message": "SMTP未配置，邮件内容已生成供预览",
                "email_content": {
                    "to": to_email,
                    "subject": f"【Cogito】{subject}",
                    "html_body": html_body
                }
            }

        return result

    def build_wrong_question_summary_html(
        self,
        report_data: Dict[str, Any],
        subject: str = "错题学习总结"
    ) -> str:
        """对外暴露错题总结HTML构建方法，便于接口直接返回文档内容。"""
        return self._build_wrong_question_summary_html(report_data, subject)

    def _build_report_html(self, report_data: Dict[str, Any], subject: str) -> str:
        """构建报告邮件HTML"""
        summary = report_data.get("report_summary", {})
        dimension = report_data.get("dimension_analysis", {})
        improvement = report_data.get("improvement_plan", {})
        suggestions = report_data.get("study_suggestions", [])
        next_steps = report_data.get("next_steps", [])
        resources = report_data.get("recommended_resources", [])

        # 构建维度分析行
        dim_rows = ""
        for name, data in dimension.items():
            score = data.get("score", 0) if isinstance(data, dict) else data
            comment = data.get("comment", "") if isinstance(data, dict) else ""
            color = self._score_color(score)
            dim_rows += f"""
            <tr>
                <td style="padding:10px;border-bottom:1px solid #eee;font-weight:500;">{name}</td>
                <td style="padding:10px;border-bottom:1px solid #eee;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <div style="flex:1;background:#f0f0f0;border-radius:10px;height:18px;">
                            <div style="width:{score}%;background:{color};height:18px;border-radius:10px;"></div>
                        </div>
                        <span style="font-weight:bold;min-width:40px;">{score}分</span>
                    </div>
                </td>
                <td style="padding:10px;border-bottom:1px solid #eee;color:#666;font-size:13px;">{comment}</td>
            </tr>"""

        # 构建建议行
        sug_rows = ""
        for s in suggestions[:5]:
            priority_color = {"高": "#ef4444", "中": "#f59e0b", "低": "#22c55e"}.get(
                s.get("priority", "中"), "#6b7280"
            )
            sug_rows += f"""
            <tr>
                <td style="padding:8px;border-bottom:1px solid #f5f5f5;">{s.get('aspect', '')}</td>
                <td style="padding:8px;border-bottom:1px solid #f5f5f5;">{s.get('suggestion', '')}</td>
                <td style="padding:8px;border-bottom:1px solid #f5f5f5;text-align:center;">
                    <span style="background:{priority_color};color:white;padding:2px 8px;border-radius:10px;font-size:12px;">
                        {s.get('priority', '中')}
                    </span>
                </td>
            </tr>"""

        # 构建资源推荐行
        res_rows = ""
        for r in resources[:5]:
            res_rows += f"""
            <tr>
                <td style="padding:8px;border-bottom:1px solid #f5f5f5;">
                    <span style="background:#dbeafe;color:#1d4ed8;padding:2px 6px;border-radius:4px;font-size:12px;">
                        {r.get('type', '')}
                    </span>
                </td>
                <td style="padding:8px;border-bottom:1px solid #f5f5f5;">{r.get('title', '')}</td>
                <td style="padding:8px;border-bottom:1px solid #f5f5f5;color:#666;font-size:13px;">{r.get('reason', '')}</td>
            </tr>"""

        return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
    body {{ font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif; color: #333; line-height: 1.6; }}
    .container {{ max-width: 700px; margin: 0 auto; padding: 20px; }}
    .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 16px; text-align: center; margin-bottom: 24px; }}
    .header h1 {{ margin: 0; font-size: 24px; }}
    .header p {{ margin: 8px 0 0; opacity: 0.9; font-size: 14px; }}
    .card {{ background: #fff; border-radius: 12px; padding: 20px; margin-bottom: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }}
    .card h2 {{ margin: 0 0 16px; font-size: 18px; color: #1e293b; border-bottom: 2px solid #6366f1; padding-bottom: 8px; }}
    .score-badge {{ display: inline-block; padding: 8px 20px; border-radius: 20px; font-size: 20px; font-weight: bold; color: white; }}
    table {{ width: 100%; border-collapse: collapse; }}
    .footer {{ text-align: center; color: #94a3b8; font-size: 12px; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; }}
</style></head>
<body>
<div class="container">
    <div class="header">
        <h1>📊 {subject}</h1>
        <p>由 Cogito AI 学习平台自动生成</p>
    </div>

    <div class="card" style="text-align:center;">
        <h2>综合评估</h2>
        <div class="score-badge" style="background:{self._score_color(summary.get('overall_score', 0))};">
            {summary.get('overall_score', 0)}分
        </div>
        <p style="margin:12px 0 0;font-size:16px;font-weight:500;">等级：{summary.get('rank', 'N/A')}</p>
        <p style="color:#64748b;font-size:14px;">正确率 {summary.get('accuracy', 0)}%</p>
    </div>

    <div class="card">
        <h2>📈 能力维度分析</h2>
        <table>
            <thead><tr>
                <th style="text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;">维度</th>
                <th style="text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;width:200px;">得分</th>
                <th style="text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;">评语</th>
            </tr></thead>
            <tbody>{dim_rows}</tbody>
        </table>
    </div>

    <div class="card">
        <h2>🎯 提升计划</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
            <div style="background:#fef2f2;padding:12px;border-radius:8px;">
                <strong style="color:#dc2626;">短期（1-2周）</strong>
                <ul style="margin:8px 0 0;padding-left:16px;">{"".join(f"<li style='font-size:13px;'>{x}</li>" for x in improvement.get('short_term', []))}</ul>
            </div>
            <div style="background:#fffbeb;padding:12px;border-radius:8px;">
                <strong style="color:#d97706;">中期（1-2月）</strong>
                <ul style="margin:8px 0 0;padding-left:16px;">{"".join(f"<li style='font-size:13px;'>{x}</li>" for x in improvement.get('medium_term', []))}</ul>
            </div>
            <div style="background:#ecfdf5;padding:12px;border-radius:8px;">
                <strong style="color:#059669;">长期（3-6月）</strong>
                <ul style="margin:8px 0 0;padding-left:16px;">{"".join(f"<li style='font-size:13px;'>{x}</li>" for x in improvement.get('long_term', []))}</ul>
            </div>
        </div>
    </div>

    <div class="card">
        <h2>💡 学习建议</h2>
        <table>
            <thead><tr>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #e2e8f0;">方面</th>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #e2e8f0;">建议</th>
                <th style="text-align:center;padding:8px;border-bottom:2px solid #e2e8f0;">优先级</th>
            </tr></thead>
            <tbody>{sug_rows}</tbody>
        </table>
    </div>

    <div class="card">
        <h2>📚 推荐学习资源</h2>
        <table>
            <thead><tr>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #e2e8f0;">类型</th>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #e2e8f0;">资源</th>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #e2e8f0;">推荐理由</th>
            </tr></thead>
            <tbody>{res_rows}</tbody>
        </table>
    </div>

    <div class="card">
        <h2>🚀 下一步行动</h2>
        <ol style="padding-left:20px;">{"".join(f"<li style='margin-bottom:8px;'>{x}</li>" for x in next_steps)}</ol>
    </div>

    <div class="footer">
        <p>此报告由 Cogito AI 学习平台自动生成</p>
        <p>基于讯飞星火大模型驱动的智能评估系统</p>
    </div>
</div>
</body></html>"""

    def _build_wrong_question_summary_html(self, report_data: Dict[str, Any], subject: str) -> str:
        """构建错题学习总结HTML。"""
        summary = report_data.get("report_summary", {})
        knowledge_breakdown = report_data.get("knowledge_breakdown", [])
        question_reviews = report_data.get("question_reviews", [])
        study_plan = report_data.get("study_plan", {})
        recommended_actions = report_data.get("recommended_actions", [])
        total_wrong_questions = report_data.get("total_wrong_questions", len(question_reviews))
        topic = report_data.get("topic", "错题复盘")
        generated_at = report_data.get("generated_at", "")

        weak_points_html = "".join(
            f"<li>{item}</li>" for item in summary.get("top_weak_points", [])
        ) or "<li>暂无明确薄弱点，请重新生成总结。</li>"

        patterns_html = "".join(
            f"<li>{item}</li>" for item in summary.get("top_mistake_patterns", [])
        ) or "<li>暂无明显共性错误模式。</li>"

        breakdown_rows = "".join(
            f"""
            <tr>
                <td style="padding:10px;border-bottom:1px solid #eee;font-weight:600;">{item.get('knowledge_point', '')}</td>
                <td style="padding:10px;border-bottom:1px solid #eee;text-align:center;">{item.get('count', 0)}</td>
                <td style="padding:10px;border-bottom:1px solid #eee;color:#475569;">{item.get('reason', '')}</td>
            </tr>
            """
            for item in knowledge_breakdown
        ) or """
            <tr>
                <td colspan="3" style="padding:12px;color:#64748b;text-align:center;">暂无知识点拆解数据</td>
            </tr>
            """

        review_cards = "".join(
            f"""
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px;background:#f8fafc;">
                <div style="font-weight:700;color:#0f172a;margin-bottom:8px;">{item.get('question_text', '')}</div>
                <div style="font-size:14px;color:#475569;margin-bottom:4px;"><strong>你的答案：</strong>{item.get('user_answer', '')}</div>
                <div style="font-size:14px;color:#166534;margin-bottom:4px;"><strong>正确答案：</strong>{item.get('correct_answer', '')}</div>
                <div style="font-size:14px;color:#b45309;margin-bottom:4px;"><strong>错因：</strong>{item.get('mistake_reason', '')}</div>
                <div style="font-size:14px;color:#1d4ed8;"><strong>复习重点：</strong>{item.get('review_focus', '')}</div>
            </div>
            """
            for item in question_reviews
        ) or "<p style='color:#64748b;'>暂无重点错题复盘内容。</p>"

        plan_sections = [
            ("今天", "#dbeafe", "#1d4ed8", study_plan.get("today", [])),
            ("本周", "#fef3c7", "#b45309", study_plan.get("this_week", [])),
            ("下周", "#dcfce7", "#15803d", study_plan.get("next_week", [])),
        ]
        plan_html = "".join(
            f"""
            <div style="background:{bg};border-radius:12px;padding:16px;">
                <div style="font-weight:700;color:{color};margin-bottom:10px;">{title}</div>
                <ul style="margin:0;padding-left:18px;color:#334155;">
                    {''.join(f'<li style="margin-bottom:8px;">{item}</li>' for item in items) or '<li>暂无安排</li>'}
                </ul>
            </div>
            """
            for title, bg, color, items in plan_sections
        )

        actions_html = "".join(
            f"<li style='margin-bottom:8px;'>{item}</li>" for item in recommended_actions
        ) or "<li>先完成本轮错题复盘，再补做同类型练习。</li>"

        return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
    body {{ font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif; color: #334155; line-height: 1.65; background: #f8fafc; }}
    .container {{ max-width: 760px; margin: 0 auto; padding: 24px; }}
    .header {{ background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%); color: white; padding: 28px; border-radius: 20px; margin-bottom: 20px; }}
    .header h1 {{ margin: 0; font-size: 28px; }}
    .header p {{ margin: 8px 0 0; color: rgba(255,255,255,0.88); }}
    .card {{ background: white; border-radius: 16px; padding: 20px; margin-bottom: 16px; box-shadow: 0 10px 24px rgba(15,23,42,0.06); }}
    .card h2 {{ margin: 0 0 16px; font-size: 18px; color: #0f172a; }}
    table {{ width: 100%; border-collapse: collapse; }}
    .pill {{ display: inline-block; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }}
    .footer {{ text-align: center; color: #94a3b8; font-size: 12px; margin-top: 24px; }}
</style></head>
<body>
<div class="container">
    <div class="header">
        <h1>{subject}</h1>
        <p>主题：{topic}</p>
        <p>共汇总 {total_wrong_questions} 道错题{f" · 生成时间 {generated_at}" if generated_at else ""}</p>
    </div>

    <div class="card">
        <h2>一、总体判断</h2>
        <p style="margin:0 0 12px;font-size:16px;color:#0f172a;">{summary.get('core_issue', '暂无总体结论')}</p>
        <span class="pill" style="background:{'#fee2e2' if summary.get('accuracy_risk') == '高' else '#fef3c7' if summary.get('accuracy_risk') == '中' else '#dcfce7'};color:{'#b91c1c' if summary.get('accuracy_risk') == '高' else '#b45309' if summary.get('accuracy_risk') == '中' else '#15803d'};">
            风险等级：{summary.get('accuracy_risk', '中')}
        </span>
    </div>

    <div class="card">
        <h2>二、高频薄弱点</h2>
        <ul style="margin:0;padding-left:18px;">{weak_points_html}</ul>
    </div>

    <div class="card">
        <h2>三、共性错误模式</h2>
        <ul style="margin:0;padding-left:18px;">{patterns_html}</ul>
    </div>

    <div class="card">
        <h2>四、知识点拆解</h2>
        <table>
            <thead>
                <tr>
                    <th style="text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;">知识点</th>
                    <th style="text-align:center;padding:10px;border-bottom:2px solid #e2e8f0;">次数</th>
                    <th style="text-align:left;padding:10px;border-bottom:2px solid #e2e8f0;">原因</th>
                </tr>
            </thead>
            <tbody>{breakdown_rows}</tbody>
        </table>
    </div>

    <div class="card">
        <h2>五、重点错题复盘</h2>
        {review_cards}
    </div>

    <div class="card">
        <h2>六、复习计划</h2>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">{plan_html}</div>
    </div>

    <div class="card">
        <h2>七、下一步行动</h2>
        <ol style="margin:0;padding-left:18px;">{actions_html}</ol>
    </div>

    <div class="footer">
        <p>此总结由 Cogito AI 自动生成，可用于错题复盘、课堂演示与邮件分享。</p>
    </div>
</div>
</body></html>"""

    def _score_color(self, score: float) -> str:
        if score >= 85:
            return "#22c55e"
        elif score >= 70:
            return "#6366f1"
        elif score >= 60:
            return "#f59e0b"
        else:
            return "#ef4444"

    async def _send_via_smtp(
        self,
        to_email: str,
        subject: str,
        html_body: str,
        smtp_host: str,
        smtp_user: str,
        smtp_password: str
    ) -> Dict[str, Any]:
        """通过SMTP发送邮件"""
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = smtp_user
        msg['To'] = to_email
        msg.attach(MIMEText(html_body, 'html', 'utf-8'))

        try:
            # QQ邮箱SMTP
            if 'qq.com' in smtp_host:
                server = smtplib.SMTP_SSL(smtp_host, 465)
            else:
                server = smtplib.SMTP(smtp_host, 587)
                server.starttls()

            server.login(smtp_user, smtp_password)
            server.sendmail(smtp_user, to_email, msg.as_string())
            server.quit()
            return {"success": True, "message": f"邮件已成功发送到 {to_email}"}
        except Exception as e:
            return {"success": False, "message": f"邮件发送失败: {str(e)}"}


# 全局实例
email_service = EmailService()
