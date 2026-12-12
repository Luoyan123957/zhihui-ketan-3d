export async function withTimeout(ms, request, parentSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort(parentSignal.reason);
  if (parentSignal?.aborted) cancel();
  else parentSignal?.addEventListener('abort', cancel);
  let timedOut = false;
  const timer = setTimeout(() => {
    if (controller.signal.aborted) return;
    timedOut = true;
    controller.abort();
  }, ms);
  try {
    return await request(controller.signal);
  } catch (error) {
    if (timedOut) throw new DOMException('请求超时', 'TimeoutError');
    throw error;
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener('abort', cancel);
  }
}
