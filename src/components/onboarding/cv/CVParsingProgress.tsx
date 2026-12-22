import { CVLoadingProgress } from "./CVLoadingProgress";

export function CVParsingProgress({ fileName }: { fileName: string }) {
  return <CVLoadingProgress fileName={fileName} />;
}
