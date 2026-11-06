// data.boston.gov runs CKAN. Datasets keep their name but their resource ids change when the city republishes,
// so we look the current table up by dataset name each time.
import { getJSON } from "./core.mjs";
export const CKAN = "https://data.boston.gov/api/3/action/";
export async function ckanRows(fetchFn, ids, q = {}) {
  let lastErr = null;
  for (const id of ids) {
    try {
      const p = await getJSON(fetchFn, CKAN + "package_show?id=" + encodeURIComponent(id), 15000);
      const res = (((p || {}).result || {}).resources || []).find((r) => r.datastore_active);
      if (!res) { lastErr = new Error("no table in " + id); continue; }
      const d = await getJSON(fetchFn, CKAN + "datastore_search?" + new URLSearchParams({ resource_id: res.id, limit: "500", ...q }), 20000);
      return ((d || {}).result || {}).records || [];
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("no datastore found for " + ids[0]);
}
