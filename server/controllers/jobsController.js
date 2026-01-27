import axios from "axios";
export const getJobs = async (req, res) => {
  try {
    const { data } = await axios.get("https://himalayas.app/jobs/api?limit=20");
    //console.log(data.jobs);
    res.json({
      data: data.jobs,
    });
  } catch (error) {
    console.error("❌ Job API failed:", error.message);

    res.json({
      data: [
        {
          id: 1,
          title: "Frontend Developer",
          company: "HireHut",
          location: "Remote",
          salary: "$40k - $60k",
        },
        {
          id: 2,
          title: "Backend Engineer",
          company: "TechNova",
          location: "India",
          salary: "$50k - $70k",
        },
      ],
    });
  }
};
