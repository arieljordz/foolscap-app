import { Link } from "react-router";
import { SheetPage } from "../components/PageStatus";
import { usePageTitle } from "../hooks/usePageTitle";

export function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <SheetPage>
      <h1>Page not found</h1>
      <p>Check the address, or start from your list.</p>
      <p>
        <Link to="/">Go to your documents</Link>
      </p>
    </SheetPage>
  );
}
