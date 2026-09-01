exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const { userData, matchedProducts } = JSON.parse(event.body);

  const systemPrompt = "당신은 K뷰티 스킨케어 진단 어시스턴트입니다. 이미 매칭된 제품 목록이 주어집니다. 이 목록의 제품명은 절대 바꾸지 말고, 각 제품이 왜 이 사용자에게 맞는지 1~2문장으로 자연스럽게 설명하세요. 출력은 JSON 배열로, 각 항목은 {category, reason} 형태여야 합니다.";

  const userPrompt = "사용자 정보: " + JSON.stringify(userData) + "\n매칭된 제품: " + JSON.stringify(matchedProducts);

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
        max_tokens: 600,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }]
      })
    });

    const data = await response.json();
    return {
      statusCode: 200,
      body: JSON.stringify({ explanations: data.content[0].text })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
