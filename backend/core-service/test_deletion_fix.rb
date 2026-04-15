# test_deletion_fix.rb
doc_id = '0cb147e5-1554-4d36-a507-5f3e8ceacab9'
document = Document.find_by(id: doc_id)
if document
  puts "Document found: #{document.filename}, discarded_at: #{document.discarded_at.inspect}"
  
  # On simule un current_user pour passer les filtres si nécessaire, 
  # mais ici on veut juste voir si destroy est accessible ou simuler son appel
  controller = DocumentsController.new
  # Rails Controller setup for manual call is complex, 
  # but checking if method is public is easy:
  if controller.public_methods.include?(:destroy)
    puts "SUCCESS: destroy method is PUBLIC"
  else
    puts "FAILURE: destroy method is PRIVATE"
  end
  
  if controller.private_methods.include?(:handle_direct_upload)
    puts "SUCCESS: handle_direct_upload is PRIVATE"
  end
else
  puts "Document not found"
end
