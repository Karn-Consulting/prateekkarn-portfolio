// A visit is recorded exactly once: with the visitor's address when it arrives in time,
// without it when the wait runs out, and at once when the visitor is about to leave.
export function scheduleVisit(options: {
  address: Promise<string | undefined>;
  waitMs: number;
  send: (ip?: string) => void;
}): () => void {
  let sent = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const fire = (ip?: string) => {
    if (sent) return;
    sent = true;
    clearTimeout(timer);
    options.send(ip);
  };
  timer = setTimeout(() => fire(), options.waitMs);
  options.address.then(fire, () => fire());
  return () => fire();
}
