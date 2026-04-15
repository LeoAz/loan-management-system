# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_03_05_000000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"
  enable_extension "pgcrypto"

  create_table "complaints", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.text "admin_comment"
    t.date "complaint_date", null: false
    t.datetime "created_at", null: false
    t.uuid "created_by_id", null: false
    t.datetime "discarded_at"
    t.uuid "loan_folder_id", null: false
    t.datetime "processed_at"
    t.uuid "processed_by_id"
    t.text "reason", null: false
    t.integer "status", default: 0, null: false
    t.datetime "updated_at", null: false
    t.index ["complaint_date"], name: "index_complaints_on_complaint_date"
    t.index ["created_by_id"], name: "index_complaints_on_created_by_id"
    t.index ["discarded_at"], name: "index_complaints_on_discarded_at"
    t.index ["loan_folder_id"], name: "index_complaints_on_loan_folder_id"
    t.index ["processed_by_id"], name: "index_complaints_on_processed_by_id"
    t.index ["status"], name: "index_complaints_on_status"
  end

  create_table "countries", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "code"
    t.datetime "created_at", null: false
    t.string "currency"
    t.datetime "discarded_at"
    t.string "name"
    t.datetime "updated_at", null: false
    t.index ["code"], name: "index_countries_on_code"
    t.index ["discarded_at"], name: "index_countries_on_discarded_at"
  end

  create_table "documents", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "category"
    t.datetime "created_at", null: false
    t.datetime "discarded_at"
    t.uuid "documentable_id", null: false
    t.string "documentable_type", null: false
    t.string "file_service_identifier", null: false
    t.string "filename"
    t.datetime "updated_at", null: false
    t.index ["discarded_at"], name: "index_documents_on_discarded_at"
    t.index ["documentable_type", "documentable_id"], name: "index_documents_on_documentable_type_and_documentable_id"
  end

  create_table "loan_activities", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.text "description"
    t.string "key"
    t.uuid "loan_folder_id", null: false
    t.json "metadata"
    t.datetime "updated_at", null: false
    t.uuid "user_id", null: false
    t.index ["loan_folder_id"], name: "index_loan_activities_on_loan_folder_id"
    t.index ["user_id"], name: "index_loan_activities_on_user_id"
  end

  create_table "loan_folders", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.decimal "amount_requested", precision: 15, scale: 2
    t.uuid "applicant_id"
    t.integer "applied_duration_months"
    t.decimal "applied_monthly_rate", precision: 5, scale: 4
    t.datetime "closed_at"
    t.uuid "country_id"
    t.datetime "created_at", null: false
    t.uuid "created_by_id"
    t.datetime "creation_date"
    t.datetime "discarded_at"
    t.date "end_date"
    t.string "folder_number", null: false
    t.uuid "guarantor_id"
    t.uuid "loan_type_id"
    t.datetime "rejected_at"
    t.uuid "rejected_by_id"
    t.text "rejection_comment"
    t.date "start_date"
    t.integer "status", default: 0, null: false
    t.datetime "submitted_at"
    t.uuid "submitted_by_id"
    t.datetime "updated_at", null: false
    t.datetime "validated_at"
    t.uuid "validated_by_id"
    t.index ["applicant_id"], name: "index_loan_folders_on_applicant_id"
    t.index ["country_id"], name: "index_loan_folders_on_country_id"
    t.index ["created_by_id"], name: "index_loan_folders_on_created_by_id"
    t.index ["discarded_at"], name: "index_loan_folders_on_discarded_at"
    t.index ["folder_number"], name: "index_loan_folders_on_folder_number", unique: true
    t.index ["guarantor_id"], name: "index_loan_folders_on_guarantor_id"
    t.index ["loan_type_id"], name: "index_loan_folders_on_loan_type_id"
    t.index ["rejected_by_id"], name: "index_loan_folders_on_rejected_by_id"
    t.index ["submitted_by_id"], name: "index_loan_folders_on_submitted_by_id"
    t.index ["validated_by_id"], name: "index_loan_folders_on_validated_by_id"
  end

  create_table "loan_types", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.boolean "active", default: true
    t.uuid "country_id"
    t.datetime "created_at", null: false
    t.text "description"
    t.datetime "discarded_at"
    t.integer "duration_months", default: 12, null: false
    t.decimal "monthly_rate", precision: 5, scale: 4, default: "0.0125"
    t.string "name", null: false
    t.datetime "updated_at", null: false
    t.index ["country_id"], name: "index_loan_types_on_country_id"
    t.index ["discarded_at"], name: "index_loan_types_on_discarded_at"
  end

  create_table "permissions", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.boolean "can_create", default: false, null: false
    t.boolean "can_delete", default: false, null: false
    t.boolean "can_read", default: false, null: false
    t.boolean "can_update", default: false, null: false
    t.boolean "can_validate", default: false, null: false
    t.datetime "created_at", null: false
    t.text "description"
    t.uuid "loan_type_id", null: false
    t.datetime "updated_at", null: false
    t.uuid "user_id", null: false
    t.index ["loan_type_id"], name: "index_permissions_on_loan_type_id"
    t.index ["user_id", "loan_type_id"], name: "index_permissions_on_user_id_and_loan_type_id", unique: true
    t.index ["user_id"], name: "index_permissions_on_user_id"
  end

  create_table "repayment_plans", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.date "due_date", null: false
    t.integer "installment_number", null: false
    t.decimal "interest_amount", precision: 15, scale: 2, null: false
    t.uuid "loan_folder_id", null: false
    t.decimal "principal_amount", precision: 15, scale: 2, null: false
    t.decimal "remaining_principal", precision: 15, scale: 2, null: false
    t.integer "status", default: 0, null: false
    t.decimal "total_amount", precision: 15, scale: 2, null: false
    t.datetime "updated_at", null: false
    t.index ["loan_folder_id", "installment_number"], name: "index_repayment_plans_on_loan_folder_id_and_installment_number", unique: true
    t.index ["loan_folder_id"], name: "index_repayment_plans_on_loan_folder_id"
  end

  create_table "repayments", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.decimal "amount", precision: 15, scale: 2, null: false
    t.datetime "created_at", null: false
    t.uuid "loan_folder_id", null: false
    t.text "notes"
    t.date "payment_date", null: false
    t.string "payment_method"
    t.string "reference_number"
    t.uuid "repayment_plan_id"
    t.integer "status", default: 0, null: false
    t.datetime "updated_at", null: false
    t.index ["loan_folder_id"], name: "index_repayments_on_loan_folder_id"
    t.index ["repayment_plan_id"], name: "index_repayments_on_repayment_plan_id"
    t.index ["status"], name: "index_repayments_on_status"
  end

  create_table "stakeholders", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "address"
    t.string "amplitude_account_number"
    t.date "birth_date"
    t.string "city"
    t.uuid "country_id"
    t.datetime "created_at", null: false
    t.datetime "discarded_at"
    t.string "email"
    t.string "first_name", null: false
    t.string "id_number"
    t.string "id_type"
    t.string "last_name", null: false
    t.jsonb "metadata", default: {}
    t.string "phone"
    t.string "profession"
    t.integer "stakeholder_type", default: 0, null: false
    t.datetime "updated_at", null: false
    t.index ["amplitude_account_number"], name: "index_stakeholders_on_amplitude_account_number"
    t.index ["country_id"], name: "index_stakeholders_on_country_id"
    t.index ["discarded_at"], name: "index_stakeholders_on_discarded_at"
    t.index ["email"], name: "index_stakeholders_on_email"
  end

  create_table "user_countries", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "country_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "user_id", null: false
    t.index ["country_id"], name: "index_user_countries_on_country_id"
    t.index ["user_id", "country_id"], name: "index_user_countries_on_user_and_country_unique", unique: true
    t.index ["user_id", "country_id"], name: "index_user_countries_on_user_id_and_country_id", unique: true
    t.index ["user_id"], name: "index_user_countries_on_user_id"
  end

  create_table "users", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.boolean "active", default: true
    t.datetime "created_at", null: false
    t.datetime "discarded_at"
    t.string "email"
    t.string "external_auth_id"
    t.string "first_name"
    t.string "last_name"
    t.string "role"
    t.datetime "updated_at", null: false
    t.string "username"
    t.index ["discarded_at"], name: "index_users_on_discarded_at"
    t.index ["email"], name: "index_users_on_email"
    t.index ["external_auth_id"], name: "index_users_on_external_auth_id"
    t.index ["username"], name: "index_users_on_username"
  end

  add_foreign_key "complaints", "loan_folders"
  add_foreign_key "complaints", "users", column: "created_by_id"
  add_foreign_key "complaints", "users", column: "processed_by_id"
  add_foreign_key "loan_activities", "loan_folders"
  add_foreign_key "loan_activities", "users"
  add_foreign_key "loan_folders", "countries"
  add_foreign_key "loan_folders", "loan_types"
  add_foreign_key "loan_folders", "stakeholders", column: "applicant_id"
  add_foreign_key "loan_folders", "stakeholders", column: "guarantor_id"
  add_foreign_key "loan_folders", "users", column: "created_by_id"
  add_foreign_key "loan_folders", "users", column: "rejected_by_id"
  add_foreign_key "loan_folders", "users", column: "submitted_by_id"
  add_foreign_key "loan_folders", "users", column: "validated_by_id"
  add_foreign_key "loan_types", "countries"
  add_foreign_key "permissions", "loan_types"
  add_foreign_key "permissions", "users"
  add_foreign_key "repayment_plans", "loan_folders"
  add_foreign_key "repayments", "loan_folders"
  add_foreign_key "repayments", "repayment_plans"
  add_foreign_key "stakeholders", "countries"
  add_foreign_key "user_countries", "countries"
  add_foreign_key "user_countries", "users"
end
