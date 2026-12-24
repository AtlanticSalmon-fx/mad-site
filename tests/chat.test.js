import { describe, expect, test } from "bun:test";
import { handleAsk, handleChat, readModelAnswer, TOOLS } from "../src/chat.js";

class Bucket {
  constructor() {
    this.store = new Map();
  }
  async put(key, value) {
    this.store.set(key, String(value));
  }
  async get(key) {
    if (!this.store.has(key)) return null;
    const text = this.store.get(key);
    return { async text() { return text; } };
  }
}

function env(ai, extra = {}) {
  return { AI: ai, RATE_LIMIT_SALT: "salt", MAD_BUCKET: new Bucket(), ...extra };
}

function ask(text, recent = null, ip = "1.2.3.4") {
  return new Request("https://mad.kalts.it/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
    body: JSON.stringify({ text, recent }),
  });
}

// A fake env.AI. message: OpenAI-style choices[0].message; raw: the whole answer as given.
function modelSays(message, { raw, fails } = {}) {
  const calls = [];
  return {
    calls,
    async run(model, input) {
      calls.push({ model, body: input });
      if (fails) throw new Error("AI error");
      return raw !== undefined ? raw : { object: "chat.completion", choices: [{ message }] };
    },
  };
}

const toolCall = (name, args) => ({ role: "assistant", content: null,
  tool_calls: [{ id: "c1", type: "function", function: { name, arguments: JSON.stringify(args) } }] });

describe("/api/chat", () => {
  test("a tool call comes back as tool and args", async () => {
    const model = modelSays(toolCall("fight", { stage: "CE-6", times: 3 }));
    const res = await handleChat(ask("最近缺钱帮我弄点"), env(model));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ tool: "fight", args: { stage: "CE-6", times: 3 } });
    const sent = model.calls[0];
    expect(sent.model).toBe("@cf/zai-org/glm-4.7-flash");
    expect(sent.body.tools.length).toBe(TOOLS.length);
    expect(sent.body.tools[0].type).toBe("function");
    expect(sent.body.messages[1].content).toBe("最近缺钱帮我弄点");
  });

  test("CHAT_MODEL picks another model", async () => {
    const model = modelSays({ content: "好" });
    await handleChat(ask("你好"), env(model, { CHAT_MODEL: "@cf/qwen/qwen3.8-27b" }));
    expect(model.calls[0].model).toBe("@cf/qwen/qwen3.8-27b");
  });

  test("text answers and the last task as context", async () => {
    const model = modelSays({ role: "assistant", content: "抽卡我做不了，得你自己来。" });
    const res = await handleChat(ask("帮我抽卡", { tool: "fight", args: { stage: "1-7" } }), env(model));
    expect(await res.json()).toEqual({ reply: "抽卡我做不了，得你自己来。" });
    expect(model.calls[0].body.messages[1].content).toContain("fight");
  });

  test("the older Workers AI shape: top-level tool_calls with object arguments, text in response", async () => {
    const call = modelSays(null, { raw: { tool_calls: [{ name: "rogue", arguments: { theme: "Sami", runs: 3 } }] } });
    expect(await (await handleChat(ask("打三局萨米"), env(call))).json()).toEqual({ tool: "rogue", args: { theme: "Sami", runs: 3 } });
    const text = modelSays(null, { raw: { response: "做不到。" } });
    expect(await (await handleChat(ask("帮我抽卡"), env(text))).json()).toEqual({ reply: "做不到。" });
  });

  test("unknown tools, broken arguments and model errors are not passed on", async () => {
    const broken = [
      toolCall("shell", {}),
      { tool_calls: [{ function: { name: "fight", arguments: "{oops" } }] },
    ];
    for (const message of broken) {
      expect((await handleChat(ask("随便"), env(modelSays(message)))).status).toBe(502);
    }
    const odd = modelSays(null, { raw: { tool_calls: [{ name: "fight", arguments: [1] }] } });
    expect((await handleChat(ask("随便"), env(odd))).status).toBe(502);
    expect((await handleChat(ask("随便"), env(modelSays({}, { fails: true })))).status).toBe(502);
    expect((await handleChat(ask("随便"), env(modelSays({}, { raw: null })))).status).toBe(502);
  });

  test("bad requests, no AI binding, switched off", async () => {
    expect((await handleChat(ask(""), env(modelSays({})))).status).toBe(400);
    expect((await handleChat(ask("清日常"), env(undefined))).status).toBe(503);
    expect((await handleChat(ask("清日常"), env(modelSays({}), { CHAT_DISABLED: "1" }))).status).toBe(503);
    const get = new Request("https://mad.kalts.it/api/chat");
    expect((await handleChat(get, env(modelSays({})))).status).toBe(405);
  });

  test("30 a day per device, and a cap for everyone", async () => {
    const model = modelSays({ content: "好" });
    const shared = env(model);
    for (let i = 0; i < 30; i++) expect((await handleChat(ask("你好"), shared)).status).toBe(200);
    expect((await handleChat(ask("你好"), shared)).status).toBe(429);
    expect((await handleChat(ask("你好", null, "5.6.7.8"), shared)).status).toBe(200);
    const capped = env(model, { CHAT_DAILY_CAP: "2" });
    await handleChat(ask("a", null, "1.1.1.1"), capped);
    await handleChat(ask("b", null, "2.2.2.2"), capped);
    expect((await handleChat(ask("c", null, "3.3.3.3"), capped)).status).toBe(429);
    expect(model.calls.length).toBe(33);
  });

  test("long text is cut and replies are capped", async () => {
    const model = modelSays({ content: "长".repeat(1000) });
    const res = await handleChat(ask("字".repeat(500)), env(model));
    expect((await res.json()).reply.length).toBe(400);
    expect(model.calls[0].body.messages[1].content.length).toBe(200);
  });

  test("readModelAnswer ignores empty answers", () => {
    expect(readModelAnswer({})).toBeNull();
    expect(readModelAnswer(null)).toBeNull();
    expect(readModelAnswer({ choices: [{ message: { content: "  " } }] })).toBeNull();
  });
});

describe("/api/ask", () => {
  const passages = [{ title: "MAA 文档 常见问题", text: "结束 adb 进程后重试连接。" }, { title: "MAD 说明", text: "日志在 logs。" }];
  const question = (body, ip = "1.2.3.4") => new Request("https://mad.kalts.it/api/ask", {
    method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify(body),
  });

  test("the answer names the passages it used, and only they are sent", async () => {
    const model = modelSays({ content: "原文：结束 **adb** 进程后重试连接。\n回答：先结束 adb 进程，再重试连接 [1]。" });
    const res = await handleAsk(question({ question: "连不上怎么办", passages }), env(model));
    expect(await res.json()).toEqual({ answer: "先结束 adb 进程，再重试连接。", sources: [1] });
    const sent = model.calls[1].body;
    expect(sent.tools).toBeUndefined();
    expect(sent.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(sent.messages[1].content).toContain("[2] MAD 说明\n日志在 logs。");
  });

  test("not found: said so anywhere, or the quote is not in the passages", async () => {
    for (const content of ["没查到。", "原文：日志在 logs。\n回答：看日志。\n没查到",
      "原文：重装系统可以解决。\n回答：重装系统。", "原文：adb\n回答：重装 adb。"]) {
      const res = await handleAsk(question({ question: "会封号吗", passages }), env(modelSays({ content })));
      expect(await res.json()).toEqual({ unknown: true });
    }
  });

  test("the source is where the quote is", async () => {
    const res = await handleAsk(question({ question: "日志在哪", passages }), env(modelSays({ content: "原文：日志在 logs。\n回答：在 logs 文件夹 [1]。" })));
    expect(await res.json()).toEqual({ answer: "在 logs 文件夹。", sources: [2] });
  });

  test("an answer in another form, or none because thinking took all tokens, is refused", async () => {
    for (const content of ["重装系统就好了。", null]) {
      const res = await handleAsk(question({ question: "连不上", passages }), env(modelSays({ content })));
      expect(res.status).toBe(502);
    }
  });

  test("long and extra passages are cut", async () => {
    const model = modelSays({ content: "没查到" });
    const many = Array.from({ length: 9 }, () => ({ title: "t", text: "长".repeat(5000) }));
    await handleAsk(question({ question: "问", passages: many }), env(model));
    expect(model.calls[1].body.messages[1].content.length).toBeLessThan(2600);
  });

  test("the reranker picks the passages; the source keeps the number the launcher knows", async () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ title: "t" + i, text: `第${i}段的内容在这里写着。` }));
    const calls = [];
    const ai = (reranked) => ({ async run(model, input) {
      calls.push(input);
      if (!input.query) return { choices: [{ message: { content: `原文：第${reranked ? 8 : 2}段的内容在这里写着。\n回答：好。` } }] };
      if (!reranked) throw new Error("reranker down");
      return { response: [{ id: 3, score: 0.1 }, { id: 8, score: 0.9 }, { id: 99, score: 1 }] };
    } });
    const ok = await handleAsk(question({ question: "问", passages: many }), env(ai(true)));
    expect(await ok.json()).toEqual({ answer: "好。", sources: [9] });
    expect(calls[0].contexts.length).toBe(10);
    expect(calls[1].messages[1].content).toContain("[1] t8\n");
    const down = await handleAsk(question({ question: "问", passages: many }), env(ai(false)));
    expect(await down.json()).toEqual({ answer: "好。", sources: [3] });
  });

  test("a quote from a passage the reranker finds irrelevant counts as not found", async () => {
    const say = async (score) => (await handleAsk(question({ question: "装在C盘可以吗", passages }), env({ async run(model, input) {
      return input.query ? { response: [{ id: 0, score }, { id: 1, score: 0.01 }] }
        : { choices: [{ message: { content: "原文：结束 adb 进程后重试连接。\n回答：可以。" } }] };
    } }))).json();
    expect(await say(0.14)).toEqual({ unknown: true });
    expect(await say(0.16)).toEqual({ answer: "可以。", sources: [1] });
  });

  test("a quote may be one letter off, not reworded", async () => {
    const long = [{ title: "t", text: "自动化工具可能会触发部分杀毒软件的启发式检测，出现误报并不一定代表软件存在恶意行为。" }];
    const say = async (quote) => (await handleAsk(question({ question: "报毒", passages: long }),
      env(modelSays({ content: `原文：${quote}\n回答：是误报。` })))).json();
    expect(await say("自动化工具有可能会触发部分杀毒软件的启发式检测，出现误报并不一定代表软件存在恶意行为。")).toEqual({ answer: "是误报。", sources: [1] });
    expect(await say("自动化工具不会触发任何杀毒软件的检测，出现误报说明软件存在恶意行为。")).toEqual({ unknown: true });
  });

  test("needs a question and a passage", async () => {
    const e = env(modelSays({ content: "没查到" }));
    expect((await handleAsk(question({ question: "", passages }), e)).status).toBe(400);
    expect((await handleAsk(question({ question: "问", passages: [] }), e)).status).toBe(400);
  });

  test("shares the daily limit with /api/chat", async () => {
    const e = env(modelSays({ content: "没查到" }));
    for (let i = 0; i < 15; i++) {
      expect((await handleChat(ask("你好"), e)).status).toBe(200);
      expect((await handleAsk(question({ question: "问", passages }), e)).status).toBe(200);
    }
    expect((await handleAsk(question({ question: "问", passages }), e)).status).toBe(429);
  });
});
