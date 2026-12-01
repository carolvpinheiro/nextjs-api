"use client";

import { useState } from "react";
import ProjectOverview from "./ProjectOverview";
import ProjectTasks from "../tasks/ProjectTasks";
import ProjectMilestones from "../milestones/ProjectMilestones";
import ProjectComments from "../comments/ProjectComments";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "tasks", label: "Tasks" },
  { id: "milestones", label: "Milestones" },
  // { id: "attachments", label: "Attachments" },
  { id: "comments", label: "Comments" },
];

export default function ProjectTabs({ projectId, description }) {
  // state responsble to manage the tabs displaying the correct page
  // set the current tab when clicked by take the tabs id
  const [activeTab, setActiveTab] = useState("overview");

  // veriy the activit tab and store its lable
  const activeLabel = tabs.find((tab) => tab.id === activeTab)?.label;

  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label="Project sections"
        className="flex gap-4 overflow-x-auto border-b border-[#E9E1E7]"
      >
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`shrink-0 whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[#21665E] ${
              activeTab === id
                ? "border-[#21665E] text-[#21665E]"
                : "border-transparent text-slate-600 hover:text-[#21665E]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <ProjectOverview
          key={projectId}
          projectId={projectId}
          description={description}
          onViewSection={setActiveTab}
        />
      )}

      {/* load the task list when the user opens the Tasks section */}
      {activeTab === "tasks" && <ProjectTasks projectId={projectId} />}

      {/* load the milestones list when the user opens the milestones section */}
      {activeTab === "milestones" && (
        <ProjectMilestones key={projectId} projectId={projectId} />
      )}

      {/* load the comments list when the user opens the Comments section */}
      {activeTab === "comments" && (
        <ProjectComments key={projectId} projectId={projectId} />
      )}

      {activeTab === "attachments" && (
        <p className="text-sm text-slate-600">
          {activeLabel} will be available here once this section is connected.
        </p>
      )}
    </div>
  );
}
