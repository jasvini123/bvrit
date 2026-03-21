import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/axios.js";
import { TagInput } from "../components/TagInput.jsx";
import { MedTable } from "../components/MedTable.jsx";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const emptyProfile = {
  bloodGroup: "",
  dob: "",
  allergies: [],
  conditions: [],
  medications: [],
  emergencyContacts: []
};

const StepPills = ({ current, total }) => {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="wizard-top">
      <div className="wizard-meta">
        <div className="wizard-title">Profile setup</div>
        <div className="wizard-sub">Step {current} of {total}</div>
      </div>
      <div className="progress">
        <div className="progress-bar" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const ProfileSetup = ({ mode = "setup" }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isEdit = mode === "edit" || location.pathname === "/profile/edit";
  const totalSteps = 4;
  const [step, setStep] = useState(1);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(isEdit);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    defaultValues: {
      bloodGroup: "",
      dob: "",
      allergies: [],
      conditions: [],
      medications: [],
      emergencyContacts: []
    }
  });

  const medicationsColumns = useMemo(
    () => [
      { key: "name", label: "Name", placeholder: "Metformin" },
      { key: "dosage", label: "Dosage", placeholder: "500mg" },
      { key: "frequency", label: "Frequency", placeholder: "2x daily" }
    ],
    []
  );

  const contactsColumns = useMemo(
    () => [
      { key: "name", label: "Name", placeholder: "Jane Doe" },
      { key: "relationship", label: "Relationship", placeholder: "Spouse" },
      { key: "phone", label: "Phone", placeholder: "+1 555 123 4567" }
    ],
    []
  );

  useEffect(() => {
    if (!isEdit) return;
    api
      .get("/profile")
      .then((res) => {
        const p = res.data.profile;
        if (p) {
          setValue("bloodGroup", p.bloodGroup || "");
          setValue("dob", p.dob ? String(p.dob).slice(0, 10) : "");
          setValue("allergies", Array.isArray(p.allergies) ? p.allergies : []);
          setValue("conditions", Array.isArray(p.conditions) ? p.conditions : []);
          setValue("medications", Array.isArray(p.medications) ? p.medications : []);
          setValue(
            "emergencyContacts",
            Array.isArray(p.emergencyContacts) ? p.emergencyContacts : []
          );
        }
        setLoading(false);
      })
      .catch((err) => {
        const message = err.response?.data?.message || "Failed to load profile.";
        setServerError(message);
        setLoading(false);
      });
  }, [isEdit, setValue]);

  const next = async () => {
    console.log("Moving from step:", step); //  debug
    setServerError("");
  
    const ok =
      step === 1
        ? await trigger(["bloodGroup", "dob"])
        : true;
  
    if (!ok) return;
  
    setStep((s) => Math.min(totalSteps, s + 1));
  };

  const back = () => {
    setServerError("");
    setStep((s) => Math.max(1, s - 1));
  };

  const save = async () => {
    setServerError("");
    const ok = await trigger(["bloodGroup", "dob"]);
    if (!ok) {
      setStep(1);
      return;
    }

    const values = getValues();
    const payload = {
      bloodGroup: values.bloodGroup,
      dob: values.dob,
      allergies: values.allergies || [],
      conditions: values.conditions || [],
      medications: (values.medications || []).filter(
        (m) => m?.name?.trim() || m?.dosage?.trim() || m?.frequency?.trim()
      ),
      emergencyContacts: (values.emergencyContacts || []).filter(
        (c) => c?.name?.trim() || c?.relationship?.trim() || c?.phone?.trim()
      )
    };

    try {
      await api.put("/profile", payload);
      navigate("/dashboard");
    } catch (err) {
      const message = err.response?.data?.message || "Failed to save profile.";
      setServerError(message);
    }
  };

  const onSubmit = async () => {
    if (step !== totalSteps) return; 
    await save();
  };

  if (loading) {
    return <div className="card">Loading profile...</div>;
  }

  return (
    <div className="card wizard">
      <StepPills current={step} total={totalSteps} />

      <h1>{isEdit ? "Edit profile" : "Set up your profile"}</h1>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {step === 1 && (
          <div className="step">
            <div className="form-group">
              <label htmlFor="bloodGroup">Blood group</label>
              <select
                id="bloodGroup"
                {...register("bloodGroup", { required: "Blood group is required" })}
              >
                <option value="">Select...</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
              {errors.bloodGroup && (
                <p className="error">{errors.bloodGroup.message}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="dob">Date of birth</label>
              <input
                id="dob"
                type="date"
                {...register("dob", { required: "Date of birth is required" })}
              />
              {errors.dob && <p className="error">{errors.dob.message}</p>}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="step">
              <TagInput
                label="Allergies"
                value={watch("allergies")}
                onChange={(tags) =>
                  setValue("allergies", tags, {
                    shouldDirty: true,
                    shouldValidate: true
                  })
                }
                placeholder="Type a allergy and press Enter"
              />
            <TagInput
            label="Chronic conditions"
            value={watch("conditions")}
            onChange={(tags) =>
              setValue("conditions", tags, {
                shouldDirty: true,
                shouldValidate: true
              })
            }
            placeholder="Type a condition and press Enter"
           />
          </div>
        )}

        {step === 3 && (
          <div className="step">
            <MedTable
              title="Medications"
              rows={watch("medications")}
              onChange={(rows) => setValue("medications", rows, { shouldDirty: true })}
              columns={medicationsColumns}
            />
          </div>
        )}

        {step === 4 && (
          <div className="step">
            <MedTable
              title="Emergency contacts"
              rows={watch("emergencyContacts")}
              onChange={(rows) =>
                setValue("emergencyContacts", rows, { shouldDirty: true })
              }
              columns={contactsColumns}
            />
          </div>
        )}

        {serverError && <p className="error">{serverError}</p>}

        <div className="wizard-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={back}
            disabled={step === 1 || isSubmitting}
          >
            Back
          </button>

          {step < totalSteps ? (
           <button
           type="button"
           className="btn-primary"
           onClick={(e) => {
             e.preventDefault(); // critical fix
             next();
           }}
           disabled={isSubmitting}
         >
           Next
         </button>
          ) : (
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

