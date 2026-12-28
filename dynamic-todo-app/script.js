
document.addEventListener("DOMContentLoaded", () => {
    // Get HTML elements
    const taskForm = document.getElementById("taskForm");
    const taskInput = document.getElementById("taskInput");
    const taskList = document.getElementById("taskList");
    const taskFilter = document.getElementById("taskFilter");
    const formMessage = document.getElementById("formMessage");
    const emptyMessage = document.getElementById("emptyMessage");
    const totalTasks = document.getElementById("totalTasks");
    const pendingTasks = document.getElementById("pendingTasks");
    const completedTasks = document.getElementById("completedTasks");
    const progressText = document.getElementById("progressText");
    const clearCompletedButton = document.getElementById("clearCompleted");

    const STORAGE_KEY = "focusflow_tasks";

    // Load saved tasks safely
    let tasks = [];

    try {
        const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

        if (Array.isArray(savedTasks)) {
            tasks = savedTasks.filter(
                task =>
                    task &&
                    typeof task.id === "string" &&
                    typeof task.text === "string" &&
                    typeof task.completed === "boolean"
            );
        }
    } catch (error) {
        console.error("Could not load saved tasks:", error);
    }

    // Save tasks to browser storage
    function saveTasks() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
            return true;
        } catch (error) {
            console.error("Could not save tasks:", error);
            formMessage.textContent =
                "Could not save tasks. Your browser storage may be full or disabled.";
            return false;
        }
    }

    // Render the task list
    function renderTasks() {
        taskList.replaceChildren();

        const filter = taskFilter.value;

        const visibleTasks = tasks.filter(task => {
            if (filter === "pending") return !task.completed;
            if (filter === "completed") return task.completed;
            return true;
        });

        visibleTasks.forEach(task => {
            const item = document.createElement("li");
            item.className = "task-item";
            item.classList.toggle("completed", task.completed);

            // Completion checkbox
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "task-checkbox";
            checkbox.checked = task.completed;
            checkbox.setAttribute(
                "aria-label",
                `Mark ${task.text} as ${task.completed ? "pending" : "completed"}`
            );

            checkbox.addEventListener("change", () => {
                task.completed = checkbox.checked;
                saveTasks();
                renderTasks();
            });

            // Task text
            const text = document.createElement("span");
            text.className = "task-text";
            text.textContent = task.text;

            // Action buttons
            const actions = document.createElement("div");
            actions.className = "task-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "edit-btn";
            editButton.textContent = "Edit";
            editButton.setAttribute("aria-label", `Edit ${task.text}`);

            editButton.addEventListener("click", () => {
                const updatedText = prompt("Edit your task:", task.text);

                if (updatedText === null) return;

                if (!updatedText.trim()) {
                    alert("Task cannot be empty.");
                    return;
                }

                task.text = updatedText.trim().slice(0, 200);
                saveTasks();
                renderTasks();
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-btn";
            deleteButton.textContent = "Delete";
            deleteButton.setAttribute("aria-label", `Delete ${task.text}`);

            deleteButton.addEventListener("click", () => {
                const confirmed = confirm(
                    `Are you sure you want to delete "${task.text}"?`
                );

                if (!confirmed) return;

                tasks = tasks.filter(item => item.id !== task.id);
                saveTasks();
                renderTasks();
            });

            actions.append(editButton, deleteButton);
            item.append(checkbox, text, actions);
            taskList.appendChild(item);
        });

        // Update summary counters
        const completedCount = tasks.filter(task => task.completed).length;
        const pendingCount = tasks.length - completedCount;

        totalTasks.textContent = tasks.length;
        pendingTasks.textContent = pendingCount;
        completedTasks.textContent = completedCount;

        // Update empty state
        emptyMessage.hidden = visibleTasks.length > 0;

        if (tasks.length === 0) {
            emptyMessage.textContent =
                "No tasks yet. Add your first task above!";
        } else if (visibleTasks.length === 0) {
            emptyMessage.textContent = "No tasks match this filter.";
        }

        // Update progress message
        if (tasks.length === 0) {
            progressText.textContent = "Let's get started!";
        } else if (completedCount === tasks.length) {
            progressText.textContent = "Amazing! All tasks completed.";
        } else {
            progressText.textContent =
                `${completedCount} of ${tasks.length} tasks completed`;
        }

        clearCompletedButton.disabled = completedCount === 0;
    }

    // Add a new task
    taskForm.addEventListener("submit", event => {
        event.preventDefault();

        const text = taskInput.value.trim();

        if (!text) {
            formMessage.textContent = "Please enter a task first.";
            taskInput.focus();
            return;
        }

        if (text.length > 200) {
            formMessage.textContent =
                "Please keep your task under 200 characters.";
            return;
        }

        const newTask = {
            id: crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            text: text,
            completed: false
        };

        tasks.unshift(newTask);

        if (!saveTasks()) {
            tasks.shift();
            renderTasks();
            return;
        }

        taskForm.reset();
        formMessage.textContent = "";
        taskFilter.value = "all";
        renderTasks();
        taskInput.focus();
    });

    // Filter tasks
    taskFilter.addEventListener("change", renderTasks);

    // Delete all completed tasks
    clearCompletedButton.addEventListener("click", () => {
        const completedCount = tasks.filter(task => task.completed).length;

        if (completedCount === 0) return;

        const confirmed = confirm(
            `Delete all ${completedCount} completed task(s)?`
        );

        if (!confirmed) return;

        const previousTasks = tasks;
        tasks = tasks.filter(task => !task.completed);

        if (!saveTasks()) {
            tasks = previousTasks;
        }

        renderTasks();
    });

    // Initial display
    renderTasks();
});
