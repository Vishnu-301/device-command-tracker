import { execSync } from "node:child_process";

interface AppEvent {
    time: string;
    pkg: string;
}

function adb(args: string): string {
    return execSync(`adb ${args}`, { maxBuffer: 1024 * 1024 * 50 }).toString();
}

function deviceConnected(): boolean {
    try {
        return adb("get-state").trim() === "device";
    } catch {
        return false;
    } 
}

function getRecentEvents(limit: number): AppEvent[] {
    const out = adb("shell dumpsys usagestats");

    const events: AppEvent[] = [];
    for (const line of out.split("\n")) {
        if (!line.includes("ACTIVITY_RESUMED") && !line.includes("MOVE_TO_FOREGROUND")) {
            continue;
        }
        const t = line.match(/time="?([^"]*?)"?\s+type/);
        const p = line.match(/package=(\S+)/);
        if (t && p) {
            events.push({ time: t[1], pkg: p[1] });
        }
    }
    return events.slice(-limit);
}

function main() {
    if (!deviceConnected()) {
        console.error("No device found. Check the cable and USB debugging.");
        process.exit(1);
    }

    const limit = parseInt(process.argv[2] ?? "30", 10);
    const events = getRecentEvents(limit);

    console.table(events);
}

main();