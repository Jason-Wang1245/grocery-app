import PantryApp from "./components/Pantry";
import { getItems, getGroups } from "../db/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [items, groups] = await Promise.all([getItems(), getGroups()]);
  return <PantryApp items={items} groups={groups} />;
}
