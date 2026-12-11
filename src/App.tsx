import { useMemo } from "react";
import { useRoute, href } from "./lib/router";
import { decodeSubmission } from "./lib/share";
import { getReport } from "./lib/storage";
import { SAMPLE_SUBMISSION } from "./scoring/sample";
import { Landing } from "./components/Landing";
import { Questionnaire } from "./components/Questionnaire";
import { Methodology } from "./components/Methodology";
import { ReportView } from "./components/report/ReportView";
import { Footer, Header } from "./components/ui";

export function App() {
  const route = useRoute();

  switch (route.name) {
    case "rate":
      return <Questionnaire />;
    case "methodology":
      return <Methodology />;
    case "sample":
      return <ReportView submission={SAMPLE_SUBMISSION} mode="sample" />;
    case "report":
      return <SavedReport id={route.id} />;
    case "shared":
      return <SharedReport data={route.data} />;
    default:
      return <Landing />;
  }
}

function SavedReport({ id }: { id: string }) {
  const saved = useMemo(() => getReport(id), [id]);
  if (!saved) return <NotFound message="This report isn't saved in this browser. Reports are stored locally, so open it on the device where you made it, or ask for a share link." />;
  return <ReportView key={id} submission={saved.submission} mode="saved" id={saved.id} createdAt={saved.createdAt} />;
}

function SharedReport({ data }: { data: string }) {
  const sub = useMemo(() => decodeSubmission(data), [data]);
  if (!sub || !sub.name) return <NotFound message="This share link is broken or incomplete." />;
  return <ReportView key={data} submission={sub} mode="shared" />;
}

function NotFound({ message }: { message: string }) {
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "80px 32px", textAlign: "center" }}>
        <h1 style={{ fontSize: 32, marginBottom: 12 }}>Report not found</h1>
        <p className="muted" style={{ maxWidth: 520, margin: "0 auto 24px" }}>{message}</p>
        <a className="btn btn-primary" href={href({ name: "rate" })}>Rate an idea</a>
      </main>
      <Footer />
    </>
  );
}
