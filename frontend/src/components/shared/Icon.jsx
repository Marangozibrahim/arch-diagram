import {
  Activity,
  Code,
  Database,
  GitBranch,
  GitMerge,
  Globe,
  HardDrive,
  Link,
  Lock,
  Monitor,
  Server,
  Shield,
  Zap,
} from "lucide-react";

const ICONS = {
  server: Server,
  database: Database,
  zap: Zap,
  "git-merge": GitMerge,
  shield: Shield,
  "git-branch": GitBranch,
  globe: Globe,
  monitor: Monitor,
  "hard-drive": HardDrive,
  code: Code,
  link: Link,
  lock: Lock,
  activity: Activity,
};

export default function Icon({ name, size = 20, className = "" }) {
  const Comp = ICONS[name] || Server;
  return <Comp size={size} className={className} />;
}
