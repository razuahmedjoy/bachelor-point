import robotsParser from 'robots-parser';

export class RobotsDisallowedError extends Error {
  constructor(url: string) {
    super(`robots.txt disallows ${url}`);
  }
}

/**
 * Fetches pages the way a well-behaved bot should: identifies itself, obeys
 * robots.txt (including Crawl-delay), and waits between requests to a site.
 * One instance per scrape run.
 */
export class PoliteFetcher {
  private readonly robots = new Map<string, ReturnType<typeof robotsParser> | null>();
  private lastRequestAt = 0;

  constructor(
    private readonly userAgent: string,
    private readonly delayMs: number,
    private readonly timeoutMs = 20_000,
  ) {}

  fetch = async (url: string): Promise<string> => {
    const robots = await this.robotsFor(url);
    if (robots && robots.isAllowed(url, this.userAgent) === false) {
      throw new RobotsDisallowedError(url);
    }
    const crawlDelay = (robots?.getCrawlDelay(this.userAgent) ?? 0) * 1000;
    await this.wait(Math.max(this.delayMs, crawlDelay));

    const response = await fetch(url, {
      headers: { 'User-Agent': this.userAgent, Accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(this.timeoutMs),
      redirect: 'follow',
    });
    if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
    return response.text();
  };

  private async robotsFor(url: string) {
    const origin = new URL(url).origin;
    if (!this.robots.has(origin)) {
      const robotsUrl = `${origin}/robots.txt`;
      try {
        const response = await fetch(robotsUrl, {
          headers: { 'User-Agent': this.userAgent },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        // No robots.txt (404) means everything is allowed.
        this.robots.set(origin, response.ok ? robotsParser(robotsUrl, await response.text()) : null);
      } catch {
        this.robots.set(origin, null);
      }
    }
    return this.robots.get(origin) ?? null;
  }

  private async wait(minGapMs: number) {
    const elapsed = Date.now() - this.lastRequestAt;
    if (this.lastRequestAt && elapsed < minGapMs) {
      await new Promise((resolve) => setTimeout(resolve, minGapMs - elapsed));
    }
    this.lastRequestAt = Date.now();
  }
}
