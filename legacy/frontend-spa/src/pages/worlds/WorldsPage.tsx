import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Cover } from "../../components/editorial/cover";
import { Masthead } from "../../components/editorial/masthead";
import { Card } from "../../components/ui/card";
import { Icon } from "../../components/ui/icon";
import { IconButton } from "../../components/ui/icon-button";
import { getWorlds } from "../../lib/worlds";
import styles from "./worlds.module.css";

const PAGE_SIZE = 12;

export function WorldsPage() {
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const page = Number(search.get("page") ?? "1") || 1;

  const worlds = useQuery({
    queryKey: ["worlds", page],
    queryFn: () => getWorlds(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const data = worlds.data;
  const eyebrow = `Archivio · ${data?.total ?? 0} ${(data?.total ?? 0) === 1 ? "mondo" : "mondi"}`;

  return (
    <main>
      <Masthead
        title="I tuoi mondi"
        eyebrow={eyebrow}
        lede="Ogni mondo è un volume a sé: personaggi, luoghi, sessioni, storie e pagine di riferimento raccolti sotto un'unica copertina."
        aside={
          <IconButton
            icon={<Icon name="plus" size={20} />}
            label="Nuovo mondo"
            variant="primary"
            size="sm"
            onClick={() => navigate("/worlds/new")}
            data-testid="create-world"
          />
        }
      />

      {data === undefined ? null : data.data.length === 0 ? (
        <Card variant="outlined" className={styles.empty}>
          <div className={styles.emptyInner}>
            <Icon name="map" size={32} />
            <h2 className={styles.emptyTitle}>Nessun mondo</h2>
            <p className={styles.emptyText}>
              Crea un mondo per cominciare a documentare le tue avventure.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* common/Grid `auto` with the cover minimum. */}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--grid-min-cover),1fr))] gap-6">
            {worlds.data.data.map((world) => (
              <Cover key={world.id} world={world} />
            ))}
          </div>
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} />
        </>
      )}
    </main>
  );
}

function Pagination({
  page,
  pageSize,
  total,
}: {
  page: number;
  pageSize: number;
  total: number;
}) {
  if (total <= pageSize) return null;
  return (
    <nav className={styles.pagination} aria-label="Pagine dei mondi">
      {page > 1 ? (
        <Link to={`/worlds?page=${page - 1}`}>Precedente</Link>
      ) : null}
      <span>Pagina {page}</span>
      {page * pageSize < total ? (
        <Link to={`/worlds?page=${page + 1}`}>Successiva</Link>
      ) : null}
    </nav>
  );
}
