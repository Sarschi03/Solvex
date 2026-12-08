declare const test: { skip: (name: string, callback: () => void) => void; only: (name: string, callback: () => void) => void }
declare function work(): void
declare function log(error: unknown): void

// ruleid: solvex-empty-catch
try { work() } catch (error) {}
// ok: solvex-empty-catch
try { work() } catch (error) { log(error) }
// ruleid: solvex-focused-or-skipped-test
test.skip('skipped fixture', () => work())
// ruleid: solvex-focused-or-skipped-test
test.only('focused fixture', () => work())
// ruleid: solvex-unfinished-implementation
throw new Error('Not implemented')
