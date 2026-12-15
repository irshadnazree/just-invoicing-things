import {
  Button,
  EmptyState,
  MagnifyingGlassIcon,
  Surface,
} from "@irshadnazree/just-things-ui";

export default function NoResultSection({
  title,
  setSearchTerm,
}: {
  title: string;
  setSearchTerm: (searchTerm: string) => void;
}) {
  return (
    <Surface variant="dashed">
      <EmptyState
        actions={
          <Button onClick={() => setSearchTerm("")}>Clear search</Button>
        }
        description="Try different search terms."
        icon={<MagnifyingGlassIcon size={40} />}
        title={`No ${title} found`}
      />
    </Surface>
  );
}
