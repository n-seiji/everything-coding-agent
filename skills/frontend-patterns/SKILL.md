---
name: frontend-patterns
description: Use when a React component needs a worked example of composition, compound components, a small custom hook, a reducer, memoization or code splitting, form validation, or keyboard and focus handling.
---

# React patterns

Worked examples for component structure. Conventions (typing, naming, where each kind of state lives, error boundaries, test layout) are out of scope: follow the project's rules, and match the surrounding code where it already does something differently. Reach for a pattern here when the component's real complexity calls for it, not before.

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

Related parts share state through a context private to the family, so the caller arranges the parts freely without threading props. The value is memoized so consumers re-render only when it changes.

```tsx
type TabsContextValue = Readonly<{ activeTab: string; setActiveTab: (tab: string) => void }>;

const TabsContext = createContext<TabsContextValue | undefined>(undefined);

const useTabs = (): TabsContextValue => {
  const context = useContext(TabsContext);
  if (!context) throw new Error("Tab must be rendered inside Tabs");
  return context;
};

export const Tabs = ({ children, defaultTab }: Readonly<{ children: React.ReactNode; defaultTab: string }>) => {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const value = useMemo(() => ({ activeTab, setActiveTab }), [activeTab]);
  return <TabsContext.Provider value={value}>{children}</TabsContext.Provider>;
};

export const Tab = ({ id, children }: Readonly<{ id: string; children: React.ReactNode }>) => {
  const { activeTab, setActiveTab } = useTabs();
  return (
    <button role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)}>
      {children}
    </button>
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
const HeavyChart = lazy(() => import("./HeavyChart"));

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

## Keyboard and focus

- Prefer the semantic element (`button`, `dialog`, `details`) over an ARIA role on a `div`; the element brings keyboard behavior with it.
- A custom widget needs the full keyboard contract for its role (arrow keys, `Enter`, `Escape`) and the matching state attributes (`aria-expanded`, `aria-selected`).
- Opening a dialog moves focus into it and traps it there; closing returns focus to the element that opened it.
