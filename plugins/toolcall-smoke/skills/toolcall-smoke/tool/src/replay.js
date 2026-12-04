import { CASES } from './cases.js';
import { normalise } from './client.js';
import { grade } from './grade.js';

function hasTaggedCall(reasoning, tools) {
  for (const match of reasoning.matchAll(/<tool_call>([\s\S]*?)<\/tool_call>/gi)) {
    try {
      const call = JSON.parse(match[1]);
      if (Object.hasOwn(call, 'arguments') && tools.some(t => t.function.name === call.name)) return true;
    } catch { /* Ignore incomplete or illustrative fragments. */ }
  }
  return false;
}

export function replay(caseId, data) {
  const testCase = CASES.find(c => c.id === caseId);
  if (!testCase) throw new Error('Unknown case. Use --list to see case IDs.');
  const choice = data?.choices?.[0];
  const msg = choice?.message;
  if (!Array.isArray(data?.choices) || data.choices.length !== 1 ||
      msg?.role !== 'assistant' || typeof choice.finish_reason !== 'string' || !choice.finish_reason ||
      [msg.content, msg.reasoning, msg.reasoning_content].some(v => v != null && typeof v !== 'string') ||
      (msg.tool_calls != null && (!Array.isArray(msg.tool_calls) || msg.tool_calls.some(c => !c?.function)))) {
    throw new Error('Expected one finished Chat Completions assistant message with text or function calls.');
  }
  const response = normalise(data);
  const { status } = grade(testCase, response);
  const tagged = status === 'NO_CALL' && [msg.reasoning_content, msg.reasoning].some(
    text => typeof text === 'string' && hasTaggedCall(text, testCase.tools)
  );
  return { case: caseId, status, finish_reason: choice.finish_reason,
    structured_calls: response.toolCalls.length, reasoning_tagged_call: tagged };
}
