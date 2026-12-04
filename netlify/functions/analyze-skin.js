exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const { image, mediaType } = JSON.parse(event.body);

  const allowedSkinTypes = ["건성", "지성", "복합성", "민감성", "트러블성", "정상"];
  const allowedConcerns = ["모공", "트러블", "색소침착", "주름/탄력", "건조함/각질", "톤/붉은기", "다크서클", "유수분밸런스"];

  const systemPrompt =
    "당신은 피부과 전문의 수준의 피부 분석 어시스턴트입니다. 얼굴 사진을 보고 피부타입과 눈에 띄는 피부 고민을 분석하세요. " +
    "피부타입은 반드시 이 목록에서만 골라 1개 이상 선택하세요: " + allowedSkinTypes.join(", ") + ". " +
    "피부 고민도 반드시 이 목록에서만 골라 1개 이상 선택하세요: " + allowedConcerns.join(", ") + ". " +
    "출력은 다른 설명 없이 JSON 객체 하나만 반환하세요. 형식: {\"skinType\": [\"...\"], \"concerns\": [\"...\"]}";

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.CLAUDE_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 300,
        system: systemPrompt,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType || "image/jpeg", data: image } },
            { type: "text", text: "이 사진 속 얼굴 피부를 분석해서 JSON으로 알려주세요." }
          ]
        }]
      })
    });

    const data = await response.json();
    const raw = data.content[0].text;
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : raw);

    const skinType = (parsed.skinType || []).filter(s => allowedSkinTypes.includes(s));
    const concerns = (parsed.concerns || []).filter(c => allowedConcerns.includes(c));

    return {
      statusCode: 200,
      body: JSON.stringify({ skinType, concerns })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
