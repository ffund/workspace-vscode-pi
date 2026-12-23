// Loaded by VS Code's two main node processes (NODE_OPTIONS in workspace-entrypoint). The memory settings in the environment are for the
// server process, which has already read them by the time that this runs. Remove them there, so that nothing that it starts inherits
// them: in particular the student's notebook kernels, where the allocator settings make training about 40% slower.
if (/\/out\/node\/entry(\.js)?$/.test(process.argv[1] || "")) {
  for (const k of ["MALLOC_ARENA_MAX", "MALLOC_TRIM_THRESHOLD_", "MALLOC_MMAP_THRESHOLD_", "NODE_OPTIONS"]) delete process.env[k];
}
