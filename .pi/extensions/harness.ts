/**
 * Harness status and lifecycle in Pi.
 *
 * The footer shows the stacks recorded for the current worktree, from
 * `harness status --json`. Application ports are OSC 8 hyperlinks:
 * ctrl/cmd-click opens them. The command and the shortcut only refresh; the
 * footer also refreshes when a session starts and after an agent run, so an
 * environment change made in bash is reflected without polling.
 *
 * `/spin-up [local|docker]` and `/spin-down` start and stop this worktree's
 * test environment. They are commands for the user, not tools for the model.
 */

import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

interface PortStatus {
	name: string;
	port: number;
	listening: boolean;
}

interface DevStatus {
	worktree: string;
	work_port: number;
	show_port: number;
	db_port: number;
	ports: PortStatus[];
}

interface TestStatus {
	mode: "local" | "docker";
	status: string;
	ports: PortStatus[];
}

interface HarnessStatus {
	worktree: string;
	replay_recording: boolean;
	dev: DevStatus | null;
	test: TestStatus | null;
}

type Theme = ExtensionContext["ui"]["theme"];

const LABELS: Record<string, string> = { database: "db", backend: "app" };
// Ports with a page behind them; the rest would open nothing useful.
const OPENABLE = new Set(["work", "show", "backend"]);

let generation = 0;

function hyperlink(text: string, url: string): string {
	return `\x1b]8;;${url}\x1b\\${text}\x1b]8;;\x1b\\`;
}

function formatPort(theme: Theme, port: PortStatus): string {
	const label = `${LABELS[port.name] ?? port.name} :${port.port}`;
	const mark = port.listening
		? theme.fg("success", "●")
		: theme.fg("dim", "○");
	const url =
		port.listening && OPENABLE.has(port.name)
			? `http://localhost:${port.port}/`
			: undefined;
	const text = url
		? hyperlink(theme.fg("accent", label), url)
		: theme.fg(port.listening ? "text" : "dim", label);
	return `${text} ${mark}`;
}

function formatLine(status: HarnessStatus, theme: Theme): string {
	const parts = [theme.fg("dim", "harness")];
	if (status.replay_recording) {
		parts.push(theme.fg("warning", "REC"));
	}
	if (status.dev) {
		// The dev database port is fixed and not worth the footer width.
		const ports = status.dev.ports.filter((port) => port.name !== "database");
		parts.push(ports.map((port) => formatPort(theme, port)).join("  "));
	} else {
		parts.push(theme.fg("dim", "no dev stack"));
	}
	if (status.test) {
		const ports = status.test.ports.map((port) => formatPort(theme, port));
		parts.push(
			[theme.fg("dim", `test ${status.test.mode}`), ...ports].join("  "),
		);
	} else {
		parts.push(theme.fg("dim", "no test env"));
	}
	return parts.join("  ");
}

async function refresh(pi: ExtensionAPI, ctx: ExtensionContext): Promise<void> {
	const current = ++generation;
	if (!ctx.hasUI) {
		return;
	}
	let status: HarnessStatus | undefined;
	try {
		const { stdout, code } = await pi.exec(
			"uv",
			["run", "--quiet", "harness", "status", "--json"],
			{ cwd: ctx.cwd, timeout: 20_000 },
		);
		if (code === 0 && stdout.trim()) {
			status = JSON.parse(stdout) as HarnessStatus;
		}
	} catch {
		status = undefined;
	}
	if (current !== generation) {
		return;
	}
	const theme = ctx.ui.theme;
	ctx.ui.setStatus(
		"harness",
		status ? formatLine(status, theme) : theme.fg("dim", "harness unavailable"),
	);
}

const SPIN_UP_TIMEOUT = 15 * 60_000;
const SPIN_DOWN_TIMEOUT = 2 * 60_000;

let spinning = false;

function lastLine(text: string): string {
	const lines = text
		.replace(/\x1b\[[0-9;]*m/g, "")
		.trim()
		.split(/\r?\n/)
		.filter((line) => line.trim());
	return (lines.at(-1) ?? "").slice(0, 200);
}

async function runSpin(
	pi: ExtensionAPI,
	ctx: ExtensionContext,
	busy: string,
	done: string,
	args: string[],
	timeout: number,
): Promise<void> {
	if (spinning) {
		ctx.ui.notify("A harness spin is already running.", "warning");
		return;
	}
	spinning = true;
	ctx.ui.setStatus("harness", ctx.ui.theme.fg("dim", `${busy}\u2026`));
	try {
		const { stdout, stderr, code, killed } = await pi.exec("uv", args, {
			cwd: ctx.cwd,
			timeout,
		});
		if (killed) {
			ctx.ui.notify(`${busy} timed out.`, "error");
		} else if (code !== 0) {
			const detail =
				lastLine(stderr) || lastLine(stdout) || `exit code ${code}`;
			ctx.ui.notify(`${busy} failed: ${detail}`, "error");
		} else {
			ctx.ui.notify(done, "info");
		}
	} catch (error) {
		const detail = error instanceof Error ? error.message : String(error);
		ctx.ui.notify(`${busy} failed: ${detail}`, "error");
	} finally {
		spinning = false;
		await refresh(pi, ctx);
	}
}

export default function harnessStatus(pi: ExtensionAPI) {
	pi.on("session_start", async (_event, ctx) => {
		await refresh(pi, ctx);
	});
	pi.on("agent_settled", async (_event, ctx) => {
		await refresh(pi, ctx);
	});
	pi.on("session_shutdown", async (_event, ctx) => {
		generation++;
		ctx.ui.setStatus("harness", undefined);
	});
	pi.registerCommand("harness-status", {
		description: "Refresh the harness status in the footer",
		handler: async (_args, ctx) => {
			await refresh(pi, ctx);
		},
	});
	pi.registerShortcut("ctrl+shift+h", {
		description: "Refresh the harness status in the footer",
		handler: async (ctx) => {
			await refresh(pi, ctx);
		},
	});
	pi.registerCommand("spin-up", {
		description: "Start this worktree's test environment",
		getArgumentCompletions: (prefix) =>
			["local", "docker"]
				.filter((mode) => mode.startsWith(prefix))
				.map((mode) => ({ value: mode, label: mode })),
		handler: async (args, ctx) => {
			const mode = args.trim() || "local";
			if (mode !== "local" && mode !== "docker") {
				ctx.ui.notify("Usage: /spin-up [local|docker]", "warning");
				return;
			}
			await runSpin(
				pi,
				ctx,
				`Starting the test environment (${mode})`,
				`Test environment is up (${mode}).`,
				["run", "--quiet", "harness", "env", "up", "--mode", mode],
				SPIN_UP_TIMEOUT,
			);
		},
	});
	pi.registerCommand("spin-down", {
		description: "Stop this worktree's test environment and remove its state",
		handler: async (_args, ctx) => {
			await runSpin(
				pi,
				ctx,
				"Stopping the test environment",
				"Test environment is down.",
				["run", "--quiet", "harness", "env", "teardown"],
				SPIN_DOWN_TIMEOUT,
			);
		},
	});
}
