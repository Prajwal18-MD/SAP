sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/m/MessageBox",
  "sap/ui/core/util/File"
], function (Controller, JSONModel, MessageToast, MessageBox, FileUtil) {
  "use strict";

  return Controller.extend("com.capgemini.wizard.controller.Wizard", {

    /* ============================================================
       LIFECYCLE
    ============================================================ */

    onInit: function () {
      this._wizard = this.byId("CreateEmployeeWizard");
      this._currentStepIdx = 0; // local tracker — never trust getCurrentStep() alone

      var oModel = new JSONModel({
        employee: {
          EmpId: "",
          FirstName: "",
          LastName: "",
          Dob: "",
          Gender: "M",
          GenderText: "Male",
          Email: "",
          Phone: "",
          Address: "",
          Department: "ENG",
          DepartmentText: "Engineering",
          JobTitle: "",
          StartDate: "",
          Salary: "",
          Currency: "INR",
          CurrencyText: "INR - Indian Rupee",
          BonusEligible: false
        },
        states: {
          EmpId:     "None",
          FirstName: "None",
          LastName:  "None",
          Dob:       "None",
          Email:     "None",
          Phone:     "None",
          Address:   "None",
          JobTitle:  "None",
          StartDate: "None",
          Salary:    "None"
        },
        stateTexts: {
          EmpId:     "",
          FirstName: "",
          LastName:  "",
          Dob:       "",
          Email:     "",
          Phone:     "",
          Address:   "",
          JobTitle:  "",
          StartDate: "",
          Salary:    ""
        },
        flags: { submitted: false }
      });

      this.getView().setModel(oModel);
      console.log("[Wizard] onInit complete. Steps will be checked after rendering.");
    },

    onAfterRendering: function () {
      var steps = this._wizard.getSteps();
      console.log("[Wizard] onAfterRendering — total steps:", steps.length);
      steps.forEach(function (s, i) {
        console.log("  Step[" + i + "] id =", s.getId());
      });
      this._currentStepIdx = 0;
      this._syncNavButtons();
    },

    /* ============================================================
       HELPERS
    ============================================================ */

    /** Returns all WizardStep children */
    _steps: function () {
      return this._wizard.getSteps();
    },

    /** Current step object */
    _curStep: function () {
      return this._steps()[this._currentStepIdx];
    },

    /**
     * Check whether step ID ends with the given short name.
     * Handles both absolute IDs and prefixed IDs like "view1--StepPersonal".
     */
    _stepIs: function (oStep, suffix) {
      return oStep && oStep.getId().indexOf(suffix) !== -1;
    },

    /** Set validation state + error text for one field */
    _setField: function (statePath, textPath, valid, msg) {
      var m = this.getView().getModel();
      m.setProperty(statePath, valid ? "None" : "Error");
      m.setProperty(textPath,  valid ? ""    : msg);
    },

    /* ============================================================
       VALIDATIONS
    ============================================================ */

    validatePersonal: function () {
      var e = this.getView().getModel().getProperty("/employee");
      console.log("[Wizard] validatePersonal →", JSON.stringify({
        EmpId: e.EmpId, FirstName: e.FirstName, LastName: e.LastName, Dob: e.Dob
      }));

      var empOk   = /^[A-Za-z0-9\-]{3,10}$/.test((e.EmpId   || "").trim());
      var fnOk    = (e.FirstName || "").trim().length >= 2;
      var lnOk    = (e.LastName  || "").trim().length >= 2;
      var dobOk   = !!(e.Dob     || "").trim();

      this._setField("/states/EmpId",     "/stateTexts/EmpId",     empOk, "Employee ID: 3–10 alphanumeric chars (e.g. EMP-001).");
      this._setField("/states/FirstName", "/stateTexts/FirstName", fnOk,  "First name must be at least 2 characters.");
      this._setField("/states/LastName",  "/stateTexts/LastName",  lnOk,  "Last name must be at least 2 characters.");
      this._setField("/states/Dob",       "/stateTexts/Dob",       dobOk, "Please select a valid date of birth.");

      console.log("[Wizard] validatePersonal result →", empOk, fnOk, lnOk, dobOk);
      return empOk && fnOk && lnOk && dobOk;
    },

    validateContact: function () {
      var e = this.getView().getModel().getProperty("/employee");
      console.log("[Wizard] validateContact →", JSON.stringify({
        Email: e.Email, Phone: e.Phone, Address: e.Address
      }));

      var emailOk   = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((e.Email || "").trim());
      var digits    = (e.Phone || "").replace(/\D/g, "");
      var phoneOk   = digits.length >= 10 && digits.length <= 15;
      var addrOk    = (e.Address || "").trim().length >= 5;

      this._setField("/states/Email",   "/stateTexts/Email",   emailOk, "Enter a valid email (e.g. name@domain.com).");
      this._setField("/states/Phone",   "/stateTexts/Phone",   phoneOk, "Phone must be 10–15 digits.");
      this._setField("/states/Address", "/stateTexts/Address", addrOk,  "Address must be at least 5 characters.");

      console.log("[Wizard] validateContact result →", emailOk, phoneOk, addrOk);
      return emailOk && phoneOk && addrOk;
    },

    validateEmployment: function () {
      var e = this.getView().getModel().getProperty("/employee");
      console.log("[Wizard] validateEmployment →", JSON.stringify({
        JobTitle: e.JobTitle, StartDate: e.StartDate
      }));

      var jobOk   = (e.JobTitle   || "").trim().length >= 2;
      var dateOk  = !!(e.StartDate || "").trim();

      this._setField("/states/JobTitle",  "/stateTexts/JobTitle",  jobOk,  "Job title: at least 2 characters.");
      this._setField("/states/StartDate", "/stateTexts/StartDate", dateOk, "Please select a start date.");

      console.log("[Wizard] validateEmployment result →", jobOk, dateOk);
      return jobOk && dateOk;
    },

    validateCompensation: function () {
      var e      = this.getView().getModel().getProperty("/employee");
      var salary = Number(e.Salary);
      var ok     = !isNaN(salary) && salary > 0;
      console.log("[Wizard] validateCompensation → salary:", e.Salary, "ok:", ok);

      this._setField("/states/Salary", "/stateTexts/Salary", ok, "Salary must be a positive number (e.g. 500000).");
      return ok;
    },

    /** Validate the current step and return true if all fields pass */
    _validateCurrentStep: function () {
      var oStep = this._curStep();
      console.log("[Wizard] _validateCurrentStep stepIdx:", this._currentStepIdx, "id:", oStep ? oStep.getId() : "none");

      if (this._stepIs(oStep, "StepPersonal"))     return this.validatePersonal();
      if (this._stepIs(oStep, "StepContact"))      return this.validateContact();
      if (this._stepIs(oStep, "StepEmployment"))   return this.validateEmployment();
      if (this._stepIs(oStep, "StepCompensation")) return this.validateCompensation();

      return true; // StepReview, StepActions — no inputs to validate
    },

    /* ============================================================
       NAVIGATION
    ============================================================ */

    onNext: function () {
      var steps = this._steps();
      console.log("[Wizard] onNext called. currentStepIdx:", this._currentStepIdx, "/ total:", steps.length);

      if (!this._validateCurrentStep()) {
        console.log("[Wizard] onNext BLOCKED — validation failed.");
        MessageToast.show("Please fill in all required fields correctly before continuing.", {
          duration: 3500,
          width: "22em"
        });
        return;
      }

      // Mark the current step valid in the Wizard's internal progress nav
      var curStep = this._curStep();
      this._wizard.validateStep(curStep);
      console.log("[Wizard] Step validated:", curStep.getId());

      // Move forward
      if (this._currentStepIdx < steps.length - 1) {
        this._currentStepIdx++;
        var nextStep = steps[this._currentStepIdx];
        console.log("[Wizard] Going to next step:", nextStep.getId(), "idx:", this._currentStepIdx);

        // nextStep() moves to the NEXT sequential step (the correct API for forward nav)
        this._wizard.nextStep();
      }

      this._syncNavButtons();
    },

    onPrev: function () {
      console.log("[Wizard] onPrev called. currentStepIdx:", this._currentStepIdx);

      if (this._currentStepIdx > 0) {
        this._currentStepIdx--;
        var prevStep = this._steps()[this._currentStepIdx];
        console.log("[Wizard] Going back to:", prevStep.getId(), "idx:", this._currentStepIdx);
        this._wizard.goToStep(prevStep, false); // false = no scroll animation
      }

      this._syncNavButtons();
    },

    onStepActivate: function (oEvent) {
      // stepActivate fires with parameter "step" (a WizardStep object)
      // Sync our local index so Prev/Next stay correct if user clicks progress nav
      var oActivated = oEvent.getParameter("step");
      var steps = this._steps();
      for (var i = 0; i < steps.length; i++) {
        if (steps[i] === oActivated || steps[i].getId() === (oActivated && oActivated.getId ? oActivated.getId() : oActivated)) {
          console.log("[Wizard] onStepActivate — activated idx:", i, "id:", steps[i].getId());
          this._currentStepIdx = i;
          break;
        }
      }
      this._syncNavButtons();
    },

    _syncNavButtons: function () {
      var idx   = this._currentStepIdx;
      var total = this._steps().length;
      console.log("[Wizard] _syncNavButtons idx:", idx, "total:", total);

      var oPrev = this.byId("PrevBtn");
      var oNext = this.byId("NextBtn");

      if (oPrev) oPrev.setVisible(idx > 0);
      if (oNext) oNext.setVisible(idx < total - 1);
    },

    /* ============================================================
       DROPDOWN CHANGE HANDLERS
    ============================================================ */

    onGenderChange: function (oEvent) {
      var key = oEvent.getSource().getSelectedKey();
      var map = { M: "Male", F: "Female", O: "Other" };
      this.getView().getModel().setProperty("/employee/GenderText", map[key] || key);
    },

    onDepartmentChange: function (oEvent) {
      var key = oEvent.getSource().getSelectedKey();
      var map = { ENG: "Engineering", HR: "Human Resources", FIN: "Finance", SAL: "Sales" };
      this.getView().getModel().setProperty("/employee/DepartmentText", map[key] || key);
    },

    onCurrencyChange: function (oEvent) {
      var key = oEvent.getSource().getSelectedKey();
      var map = { INR: "INR - Indian Rupee", USD: "USD - US Dollar", EUR: "EUR - Euro" };
      this.getView().getModel().setProperty("/employee/CurrencyText", map[key] || key);
    },

    onAddressLiveChange: function () {
      this.validateContact();
    },

    wizardCompletedHandler: function () {
      console.log("[Wizard] wizardCompletedHandler fired.");
    },

    /* ============================================================
       SUBMIT / CANCEL / DOWNLOAD
    ============================================================ */

    handleWizardSubmit: function () {
      console.log("[Wizard] handleWizardSubmit called.");
      this.validatePersonal();
      this.validateContact();
      this.validateEmployment();
      this.validateCompensation();

      var s   = this.getView().getModel().getProperty("/states");
      var all = ["EmpId","FirstName","LastName","Dob","Email","Phone","Address","JobTitle","StartDate","Salary"];
      var ok  = all.every(function (k) { return s[k] === "None"; });

      console.log("[Wizard] Final submit states:", JSON.stringify(s), "allOk:", ok);

      if (!ok) {
        MessageBox.error(
          "One or more required fields are invalid.\nPlease go back and correct the errors.",
          { title: "Validation Failed" }
        );
        return;
      }

      this.getView().getModel().setProperty("/flags/submitted", true);
      MessageBox.success(
        "Employee onboarding submitted successfully!\nYou may now download the JSON record.",
        { title: "Submission Successful" }
      );
    },

    handleWizardCancel: function () {
      MessageBox.warning("Are you sure you want to cancel? All entered data will be lost.", {
        title: "Cancel Onboarding",
        actions: [MessageBox.Action.YES, MessageBox.Action.NO],
        onClose: function (sAction) {
          if (sAction === MessageBox.Action.YES) { location.reload(); }
        }
      });
    },

    downloadJson: function () {
      var payload = JSON.stringify(
        this.getView().getModel().getProperty("/employee"), null, 2
      );
      FileUtil.save(payload, "employee", "json", "application/json");
    }

  });
});
