---
name: frontend-patterns
description: Use when a React component needs a worked example of composition, compound components, a small custom hook, a reducer, memoization or code splitting, form validation, an error boundary with retry, or keyboard and focus handling.
---

# React patterns

Worked examples for component structure. Conventions (typing, naming, where each kind of state lives, error boundaries, test layout) are out of scope: follow the project's rules. Reach for a pattern here when the component's real complexity calls for it, not before.

## Composition

Pass children instead of adding a prop for every variation.

```tsx
type CardProps = Readonly<{
  children: React.ReactNode;
  variant?: "default" | "outlined";
}>;

export const Card = ({ children, variant = "default" }: CardProps) => (
  <div className={`card card-${variant}`}>{children}</div>
);

export const CardHeader = ({ children }: Readonly<{ children: React.ReactNode }>) => (
  <div className="card-header">{children}</div>
);

// <Card><CardHeader>Title</CardHeader>…</Card>
```

## Compound components

Related parts share state through a context private to the family, so the caller arranges the parts freely without threading props. This suits local UI state confined to a small subtree, such as which panel is open; state that belongs in the URL or comes from the server stays out of it.

```tsx
type AccordionContextValue = Readonly<{ openId: string | undefined; toggle: (id: string) => void }>;

const AccordionContext = createContext<AccordionContextValue | undefined>(undefined);

const useAccordion = (): AccordionContextValue => {
  const context = useContext(AccordionContext);
  if (!context) throw new Error("AccordionItem must be rendered inside Accordion");
  return context;
};

export const Accordion = ({ children }: Readonly<{ children: React.ReactNode }>) => {
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const toggle = useCallback((id: string) => setOpenId((current) => (current === id ? undefined : id)), []);
  const value = useMemo(() => ({ openId, toggle }), [openId, toggle]);
  return <AccordionContext.Provider value={value}>{children}</AccordionContext.Provider>;
};

type AccordionItemProps = Readonly<{ id: string; title: string; children: React.ReactNode }>;

export const AccordionItem = ({ id, title, children }: AccordionItemProps) => {
  const { openId, toggle } = useAccordion();
  const isOpen = openId === id;
  return (
    <section>
      <button aria-expanded={isOpen} aria-controls={`${id}-panel`} onClick={() => toggle(id)}>
        {title}
      </button>
      <div id={`${id}-panel`} hidden={!isOpen}>
        {children}
      </div>
    </section>
  );
};
```

## Small hooks

One concern per hook; return a stable shape.

```tsx
export const useToggle = (initialValue = false): readonly [boolean, () => void] => {
  const [value, setValue] = useState(initialValue);
  const toggle = useCallback(() => setValue((current) => !current), []);
  return [value, toggle] as const;
};

export const useDebounce = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);
  return debounced;
};
```

## Reducer for local state that changes together

When several pieces of UI state move as one, model the transitions as a discriminated union so the compiler checks every case.

```tsx
type State = Readonly<{ selectedIds: readonly string[]; isEditing: boolean }>;

type Action =
  | Readonly<{ type: "toggle"; id: string }>
  | Readonly<{ type: "clear" }>
  | Readonly<{ type: "setEditing"; isEditing: boolean }>;

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "toggle":
      return {
        ...state,
        selectedIds: state.selectedIds.includes(action.id)
          ? state.selectedIds.filter((id) => id !== action.id)
          : [...state.selectedIds, action.id],
      };
    case "clear":
      return { ...state, selectedIds: [] };
    case "setEditing":
      return { ...state, isEditing: action.isEditing };
  }
};
```

## Performance

Measure first; memoization has a cost and only helps when the inputs are actually stable.

```tsx
// Derived data that is expensive to recompute
const sortedItems = useMemo(() => [...items].sort((a, b) => b.volume - a.volume), [items]);

// A pure leaf that re-renders often with the same props
export const ItemCard = React.memo(({ item }: Readonly<{ item: Item }>) => (
  <div className="item-card">{item.name}</div>
));

// A heavy component most visits never need
// lazy() wants a default export; map a named one onto it
const HeavyChart = lazy(() => import("./HeavyChart").then((module) => ({ default: module.HeavyChart })));

export const Dashboard = () => (
  <Suspense fallback={<Spinner />}>
    <HeavyChart />
  </Suspense>
);
```

For long lists, render only the visible window plus a small overscan with a virtualization library such as `@tanstack/react-virtual`.

## Form validation

Keep validation a pure function from values to errors so it can be tested without rendering. Use the project's form and schema libraries when it has them; this is the shape for a form too small to need one.

```tsx
type FormValues = Readonly<{ name: string; endDate: string }>;
type FormErrors = Readonly<Partial<Record<keyof FormValues, string>>>;

const validate = (values: FormValues): FormErrors => ({
  ...(values.name.trim() ? {} : { name: "Name is required" }),
  ...(values.endDate ? {} : { endDate: "End date is required" }),
});
```

## Error boundary with retry

Pair the boundary with the data-fetching library's reset so "retry" refetches the failed queries instead of re-rendering the same error. The example uses `react-error-boundary` and TanStack Query.

```tsx
export const SectionErrorBoundary = ({ children }: Readonly<{ children: React.ReactNode }>) => (
  <QueryErrorResetBoundary>
    {({ reset }) => (
      <ErrorBoundary
        onReset={reset}
        fallbackRender={({ resetErrorBoundary }) => (
          <div role="alert">
            <p>Something went wrong.</p>
            <button onClick={resetErrorBoundary}>Retry</button>
          </div>
        )}
      >
        {children}
      </ErrorBoundary>
    )}
  </QueryErrorResetBoundary>
);
```

## Keyboard and focus

- Prefer the semantic element (`button`, `dialog`, `details`) over an ARIA role on a `div`; the element brings keyboard behavior with it.
- A custom widget needs the full keyboard contract for its role (arrow keys, `Enter`, `Escape`) and the matching state attributes (`aria-expanded`, `aria-selected`).
- Opening a dialog moves focus into it and traps it there; closing returns focus to the element that opened it.
