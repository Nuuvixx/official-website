import PublicPage, { PublicAction } from "@/components/public-info/PublicPage";

export default function NotFound() {
  return (
    <PublicPage
      group="404"
      title={<>Page <em>not found.</em></>}
      intro="This address does not match a page on the Nuuvixx site."
      actions={<PublicAction href="/">Back to home</PublicAction>}
    />
  );
}
