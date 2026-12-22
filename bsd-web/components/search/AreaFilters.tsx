import ZoneSelect from "@/components/ZoneSelect";
import { AREA_OPTIONS } from "@/lib/areas";
import { ALL_DISTRICTS } from "@/lib/search-filters";

// Zone, Postcode and Area, shared by the Marketplace, Housing and Portal searches.
export default function AreaFilters({ id, zone = "", district = "", area = "", field, label, noZone = false }: { noZone?: boolean; id: string; zone?: string; district?: string; area?: string; field: string; label: string }) {
  return (
    <>
      {!noZone && (
        <div>
          <label htmlFor={`${id}-zone`} className={label}>Zone</label>
          <ZoneSelect id={`${id}-zone`} name="zone" defaultValue={zone} className={field} />
        </div>
      )}
      <div>
        <label htmlFor={`${id}-pc`} className={label}>Postcode</label>
        <select id={`${id}-pc`} name="district" defaultValue={district} className={field}>
          <option value="">All SA1-SA34</option>
          {ALL_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-area`} className={label}>Area</label>
        <select id={`${id}-area`} name="area" defaultValue={area} className={field}>
          <option value="">Any area</option>
          {AREA_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </select>
      </div>
    </>
  );
}
