import PantryApp from "./components/Pantry";
import { getItems, getGroups, getRecipients } from "../db/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [items, groups, recipients] = await Promise.all([getItems(), getGroups(), getRecipients()]);
  return <PantryApp items={items} groups={groups} recipients={recipients} />;
}
