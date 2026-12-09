import Link from "next/link";
import { PageHead } from "../components/ui";

export default function NotFound() {
  return (
    <div>
      <PageHead title="Page not found" sub="This LocalAudit page does not exist." crumb="404" />
      <p className="text-sm">
        <Link href="/" className="font-semibold text-coralDark hover:underline">
          ← Back to the free audit
        </Link>
      </p>
    </div>
  );
}
